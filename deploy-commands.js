require("dotenv").config();
const { REST, Routes, SlashCommandBuilder } = require("discord.js");

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const APPLICATION_ID = process.env.APPLICATION_ID;

if (!DISCORD_TOKEN) {
  console.log("❌ Faltou DISCORD_TOKEN no .env");
  process.exit(1);
}
if (!APPLICATION_ID) {
  console.log("❌ Faltou APPLICATION_ID no .env");
  process.exit(1);
}

const commands = [
  // ===== CURSOS / MÓDULOS =====
  new SlashCommandBuilder()
    .setName("curso_listar")
    .setDescription("Listar cursos disponíveis"),

  new SlashCommandBuilder()
    .setName("curso_entrar")
    .setDescription("Entrar em um curso")
    .addStringOption((o) =>
      o.setName("nome").setDescription("Nome do curso").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("modulo_listar")
    .setDescription("Listar módulos do curso atual"),

  new SlashCommandBuilder()
    .setName("modulo_entrar")
    .setDescription("Entrar em um módulo do curso atual")
    .addStringOption((o) =>
      o.setName("nome").setDescription("Key do módulo (ex: conduta)").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("modulo_sair")
    .setDescription("Sair do módulo atual"),

  // ===== AULAS =====
  new SlashCommandBuilder()
    .setName("aula_listar")
    .setDescription("Listar aulas disponíveis do módulo atual"),

  new SlashCommandBuilder()
    .setName("aula")
    .setDescription("Ver uma aula do módulo atual")
    .addIntegerOption((o) =>
      o.setName("numero").setDescription("Número da aula").setRequired(true)
    ),

  // ===== QUIZ (TEXTO) =====
  new SlashCommandBuilder()
    .setName("quiz_iniciar")
    .setDescription("Iniciar questionário (resposta escrita)"),

  new SlashCommandBuilder()
    .setName("responder")
    .setDescription("Responder a pergunta atual do questionário")
    .addStringOption((o) =>
      o.setName("texto").setDescription("Sua resposta (texto)").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("nota")
    .setDescription("Ver status atual no módulo (pending/approved/reproved)"),

  // ===== STAFF =====
  new SlashCommandBuilder()
    .setName("pendentes")
    .setDescription("Listar alunos aguardando correção (staff)"),

  new SlashCommandBuilder()
    .setName("ver_respostas")
    .setDescription("Ver as respostas do aluno pendente (staff)")
    .addUserOption((o) =>
      o.setName("aluno").setDescription("Aluno pendente").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("aprovar")
    .setDescription("Aprovar aluno pendente (staff)")
    .addUserOption((o) =>
      o.setName("aluno").setDescription("Aluno pendente").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("reprovar")
    .setDescription("Reprovar aluno pendente (staff)")
    .addUserOption((o) =>
      o.setName("aluno").setDescription("Aluno pendente").setRequired(true)
    ),
].map((c) => c.toJSON());

const rest = new REST({ version: "10" }).setToken(DISCORD_TOKEN);

(async () => {
  try {
    console.log("⏳ Registrando slash commands...");
    await rest.put(Routes.applicationCommands(APPLICATION_ID), { body: commands });
    console.log("✅ Slash commands registrados com sucesso!");
  } catch (err) {
    console.error("❌ Falha ao registrar comandos:", err);
  }
})();