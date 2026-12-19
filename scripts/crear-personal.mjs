// Crea (o actualiza) una cuenta y la autoriza para entrar al panel.
// Uso: npm run crear-personal -- correo@ejemplo.com "Nombre Apellido"
// La clave secreta y la contraseña se piden aquí y no se guardan en ningún archivo.
import { createClient } from '@supabase/supabase-js';

const [email, fullName] = process.argv.slice(2);
const url = process.env.SUPABASE_URL;

function exit(message) {
  console.error(message);
  process.exit(1);
}

if (!email || !fullName) exit('Uso: npm run crear-personal -- correo@ejemplo.com "Nombre Apellido"');
if (!url) exit('Falta SUPABASE_URL en el archivo .env');
if (!process.stdin.isTTY) exit('Ejecuta este comando en una terminal interactiva.');

function askHidden(question) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    let value = '';
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.setEncoding('utf8');
    stdin.resume();
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === '\u0003') process.exit(130);
        if (char === '\r' || char === '\n') {
          stdin.off('data', onData);
          stdin.setRawMode(false);
          stdin.pause();
          stdout.write('\n');
          resolve(value.trim());
          return;
        }
        value = char === '\u007f' || char === '\b' ? value.slice(0, -1) : value + char;
      }
    };
    stdin.on('data', onData);
  });
}

const secretKey = await askHidden('Clave secreta de Supabase (sb_secret_...): ');
const password = await askHidden(`Contraseña para ${email}: `);
if (!secretKey || !password) exit('La clave secreta y la contraseña son obligatorias.');

const supabase = createClient(url, secretKey, { auth: { persistSession: false } });
const { admin } = supabase.auth;

async function findUser() {
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.listUsers({ page, perPage: 200 });
    if (error) exit(`No se pudo consultar Supabase: ${error.message}`);
    const user = data.users.find((item) => item.email?.toLowerCase() === email.toLowerCase());
    if (user || data.users.length < 200) return user;
  }
}

const existing = await findUser();
const { data, error } = existing
  ? await admin.updateUserById(existing.id, { password })
  : await admin.createUser({ email, password, email_confirm: true });
if (error) exit(`No se pudo guardar la cuenta: ${error.message}`);

const { error: staffError } = await supabase.from('staff').upsert({ user_id: data.user.id, full_name: fullName });
if (staffError) exit(`La cuenta existe, pero no se pudo autorizar: ${staffError.message}`);

console.log(`Listo: ${email} ya puede iniciar sesión.`);
