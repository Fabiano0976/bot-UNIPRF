require("dotenv").config();
const fs = require("fs");
const path = require("path");
const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  PermissionFlagsBits,
  ChannelType,
} = require("discord.js");

// ===================== ENV =====================
const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
if (!DISCORD_TOKEN) {
  console.log("❌ Faltou DISCORD_TOKEN no .env");
  process.exit(1);
}

// ===================== CONFIG =====================
// Canais permitidos (IDs)
const CHANNELS = {
  quiz: "1459789031645773867",
  cursos: "1455646865373532363",
  aulas: "1459789392838266985",
};

// Staff Role ID
const STAFF_ROLE_ID = "1459811303894814761";

// Arquivos
const DATA_FILE = path.join(__dirname, "data.json");
const QUIZ_FILE = path.join(__dirname, "quizzes_1_12.json");

// Cooldown quiz: 30 min
const QUIZ_COOLDOWN_MS = 30 * 60 * 1000;

// ===== QUIZ CANAL TEMPORÁRIO =====
// Se você tiver uma CATEGORIA só pros quizzes, coloque o ID aqui.
// Se deixar null, ele cria o canal na lista geral do servidor.
const QUIZ_CATEGORY_ID = null; // exemplo: "123456789012345678"

// Tempo para apagar o canal depois que terminar
const QUIZ_DELETE_DELAY_MS = 60 * 1000; // 60s

// Quiz por módulo
const MODULE_TO_QUIZ_ID = {
  // Formação Básica PRF
  conduta: "1",
  modulacao: "2",
  ordem_unida: "3",

  // Abordagem & Prisão
  abordagem: "4",
  prisao: "5",
  bo: "6",
  acompanhamento_tatico: "7",

  // SAT Tático
  sat_a: "8",
  sat_b: "9",

  // Operações & Blitz
  blitz: "10",
  barreira: "11",
  operacao: "12",
};

// Cursos e módulos
const COURSES = [
  {
    name: "Formação Básica PRF",
    key: "formacao",
    modules: [
      { key: "conduta", label: "Conduta" },
      { key: "modulacao", label: "Modulação" },
      { key: "ordem_unida", label: "Ordem Unida" },
    ],
  },
  {
    name: "Abordagem & Prisão",
    key: "abordagem_prisao",
    modules: [
      { key: "abordagem", label: "Curso de Abordagem" },
      { key: "prisao", label: "Curso de Prisão" },
      { key: "bo", label: "Boletim de Ocorrência (B.O)" },
      { key: "acompanhamento_tatico", label: "Acompanhamento Tático" },
    ],
  },
  {
    name: "SAT Tático",
    key: "sat",
    modules: [
      { key: "sat_a", label: "SAT A" },
      { key: "sat_b", label: "SAT B" },
    ],
  },
  {
    name: "Operações & Blitz",
    key: "op_blitz",
    modules: [
      { key: "blitz", label: "Blitz" },
      { key: "barreira", label: "Barreira" },
      { key: "operacao", label: "Condução e organização de operação" },
    ],
  },
];

// ===================== AULAS =====================
const LESSONS = {
  conduta: {
    1: {
      title: "Conduta — Aula 1",
      text:
        "• Postura profissional (firmeza sem grosseria)\n" +
        "• Respeito ao cidadão e à equipe\n" +
        "• Evitar discussões/flood no rádio\n" +
        "• Procedimento acima de ego\n\n" +
        "✅ Regra de ouro: comunicação clara, objetiva e sem provocação.",
    },
  },
  modulacao: {
    1: {
      title: "Modulação — Aula 1",
      text:
        "• Rádio é ferramenta operacional, não conversa pessoal\n" +
        "• Seja curto e objetivo\n" +
        "• Informe sempre: local (QTH), situação e necessidade (apoio)\n\n" +
        "✅ Dica: fale só o necessário e espere o rádio limpar.",
    },
  },
  ordem_unida: {
    1: {
      title: "Ordem Unida — Aula 1",
      text:
        "• Finalidade: disciplina, coesão e padrão\n" +
        "• Comandos básicos: Sentido / Descansar / Alinhar\n" +
        "• Postura: silêncio, atenção e resposta rápida\n\n" +
        "✅ OU bem feita deixa o RP mais sério e organizado.",
    },
  },

  abordagem: {
    1: {
      title: "Abordagem — Aula 1",
      text:
        "• Apresentação + motivo\n" +
        "• Controle verbal e segurança\n" +
        "• Checagem e encerramento limpo\n" +
        "• Funções P1/P2/P3\n",
    },
  },
  prisao: {
    1: {
      title: "Prisão — Aula 1",
      text:
        "• Voz de prisão + motivo\n" +
        "• Algemamento e revista com segurança\n" +
        "• Condução e registro\n",
    },
  },
  bo: {
    1: {
      title: "B.O — Aula 1",
      text:
        "• BO objetivo: local, hora, envolvidos, fatos, provas\n" +
        "• Sem opinião pessoal\n",
    },
  },
  acompanhamento_tatico: {
    1: {
      title: "Acompanhamento Tático — Aula 1",
      text:
        "• Comunicação no rádio (rota, risco, descrição)\n" +
        "• Segurança e cerco\n",
    },
  },

  sat_a: { 1: { title: "SAT A — Aula 1", text: "• Noções de segurança, cobertura e comunicação\n• Evitar 'Rambo RP'\n" } },
  sat_b: { 1: { title: "SAT B — Aula 1", text: "• Ação crítica: disciplina, comando e decisão segura\n• Preservar civis\n" } },

  blitz: { 1: { title: "Blitz — Aula 1", text: "• Organização, sinalização e fluxo\n• Abordagem padrão e checagem\n" } },
  barreira: { 1: { title: "Barreira — Aula 1", text: "• Montagem, segurança e comunicação\n• Interceptação tática\n" } },
  operacao: { 1: { title: "Operação — Aula 1", text: "• Briefing, divisão de funções e comunicação\n• Encerramento e relatório\n" } },
};

// ===================== HELPERS (DATA) =====================
function readJSONSafe(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJSONSafe(file, obj) {
  fs.writeFileSync(file, JSON.stringify(obj, null, 2), "utf8");
}

function ensureData() {
  const base = { users: {} };
  const d = readJSONSafe(DATA_FILE, base);
  if (!d.users) d.users = {};
  writeJSONSafe(DATA_FILE, d);
  return d;
}

function getUserData(data, userId) {
  if (!data.users[userId]) data.users[userId] = {};
  const u = data.users[userId];

  if (u.courseName === undefined) u.courseName = null;
  if (u.moduleKey === undefined) u.moduleKey = null;
  if (!u.progress || typeof u.progress !== "object") u.progress = {};
  if (u.session === undefined) u.session = null;

  return u;
}

function isStaff(member) {
  if (!member) return false;
  if (member.permissions?.has?.("Administrator")) return true;
  return member.roles?.cache?.has?.(STAFF_ROLE_ID) || false;
}

function requireChannel(interaction, channelId, label) {
  if (!channelId) return true;
  if (interaction.channelId !== channelId) {
    interaction
      .reply({ content: `⚠️ Use este comando no canal certo: **${label}**.`, ephemeral: true })
      .catch(() => {});
    return false;
  }
  return true;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getCourseByName(name) {
  return COURSES.find((c) => c.name.toLowerCase() === String(name || "").toLowerCase());
}

function normalizeName(s) {
  return String(s || "").trim().toLowerCase();
}

// Normaliza pergunta de texto do JSON: aceita {q:"..."} ou {question:"..."} ou {pergunta:"..."}
function normalizeTextQuestion(q) {
  const text = q?.q || q?.question || q?.pergunta;
  if (typeof text !== "string" || !text.trim()) return null;
  return { q: text.trim() };
}

// ===================== QUIZ CHANNEL (PRIVATE) =====================
async function createPrivateQuizChannel(guild, userId, staffRoleId, botId) {
  const name = `quiz-${userId}`;

  const overwrites = [
    {
      id: guild.roles.everyone.id,
      deny: [PermissionFlagsBits.ViewChannel],
    },
    {
      id: userId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
      ],
    },
    {
      id: staffRoleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
      ],
    },
    {
      id: botId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageChannels,
      ],
    },
  ];

  const channel = await guild.channels.create({
    name,
    type: ChannelType.GuildText,
    parent: QUIZ_CATEGORY_ID || undefined,
    permissionOverwrites: overwrites,
    reason: "Canal temporário de quiz PRF",
  });

  return channel;
}

// ===================== CLIENT =====================
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
  partials: [Partials.Channel],
});

client.once("ready", () => {
  console.log(`✅ Online: ${client.user.tag}`);
});

// ===================== INTERACTIONS =====================
client.on("interactionCreate", async (interaction) => {
  try {
    if (!interaction.isChatInputCommand()) return;

    const data = ensureData();
    const u = getUserData(data, interaction.user.id);
    const cmd = interaction.commandName;

    // ===== CHANNEL ROUTING =====
    const courseCommands = new Set(["curso_listar", "curso_entrar", "modulo_listar", "modulo_entrar", "modulo_sair"]);
    if (courseCommands.has(cmd)) {
      if (!requireChannel(interaction, CHANNELS.cursos, "#cursos")) return;
    }

    const aulaCommands = new Set(["aula_listar", "aula"]);
    if (aulaCommands.has(cmd)) {
      if (!requireChannel(interaction, CHANNELS.aulas, "#aulas")) return;
    }

    // quiz_iniciar e nota ficam no canal #quiz
    const quizCommands = new Set(["quiz_iniciar", "nota"]);
    if (quizCommands.has(cmd)) {
      if (!requireChannel(interaction, CHANNELS.quiz, "#quiz")) return;
    }

    // responder NÃO prende em #quiz, porque deve ser no canal privado
    if (cmd === "responder") {
      // sem requireChannel aqui
    }

    // Staff commands: pode usar em qualquer canal
    const staffCommands = new Set(["pendentes", "ver_respostas", "aprovar", "reprovar"]);
    if (staffCommands.has(cmd)) {
      if (!isStaff(interaction.member)) {
        await interaction.reply({ content: "❌ Apenas staff pode usar isso.", ephemeral: true });
        return;
      }
    }

    // ===================== CURSOS / MÓDULOS =====================
    if (cmd === "curso_listar") {
      const list = COURSES.map((c) => `• **${c.name}**`).join("\n");
      await interaction.reply({
        content: `📚 **Cursos disponíveis:**\n${list}\n\n➡️ Use: **/curso_entrar nome:** (ex: Formação Básica PRF)`,
        ephemeral: true,
      });
      return;
    }

    if (cmd === "curso_entrar") {
      const nome = interaction.options.getString("nome", true).trim();
      const found = COURSES.find((c) => c.name.toLowerCase() === nome.toLowerCase());
      if (!found) {
        await interaction.reply({ content: "❌ Curso não encontrado. Use **/curso_listar**.", ephemeral: true });
        return;
      }

      u.courseName = found.name;
      u.moduleKey = null;
      u.session = null;
      writeJSONSafe(DATA_FILE, data);

      await interaction.reply({
        content: `✅ Você entrou no curso: **${found.name}**\n➡️ Agora use **/modulo_listar** e depois **/modulo_entrar**.`,
        ephemeral: true,
      });
      return;
    }

    if (cmd === "modulo_listar") {
      if (!u.courseName) {
        await interaction.reply({ content: "⚠️ Você ainda não escolheu curso. Use **/curso_entrar**.", ephemeral: true });
        return;
      }
      const course = getCourseByName(u.courseName);
      const mods = course.modules.map((m) => `• **${m.key}** — ${m.label}`).join("\n");
      await interaction.reply({
        content: `📦 **Módulos do curso ${course.name}:**\n${mods}\n\n➡️ Use: **/modulo_entrar nome:** (ex: conduta)`,
        ephemeral: true,
      });
      return;
    }

    if (cmd === "modulo_entrar") {
      if (!u.courseName) {
        await interaction.reply({ content: "⚠️ Primeiro escolha um curso: **/curso_entrar**.", ephemeral: true });
        return;
      }
      const nome = normalizeName(interaction.options.getString("nome", true));
      const course = getCourseByName(u.courseName);
      const ok = course.modules.some((m) => m.key === nome);
      if (!ok) {
        await interaction.reply({ content: "❌ Módulo inválido para seu curso. Use **/modulo_listar**.", ephemeral: true });
        return;
      }

      u.moduleKey = nome;
      u.session = null;
      writeJSONSafe(DATA_FILE, data);

      await interaction.reply({
        content:
          `✅ Módulo selecionado: **${nome}**\n` +
          `➡️ Aulas: **/aula_listar** e **/aula numero: 1**\n` +
          `➡️ Questionário: volte em #quiz e use **/quiz_iniciar**`,
        ephemeral: true,
      });
      return;
    }

    if (cmd === "modulo_sair") {
      u.moduleKey = null;
      u.session = null;
      writeJSONSafe(DATA_FILE, data);
      await interaction.reply({ content: "✅ Você saiu do módulo atual.", ephemeral: true });
      return;
    }

    // ===================== AULAS =====================
    if (cmd === "aula_listar") {
      if (!u.moduleKey) {
        await interaction.reply({ content: "⚠️ Escolha um módulo primeiro: **/modulo_entrar**.", ephemeral: true });
        return;
      }
      const lessons = LESSONS[u.moduleKey] || {};
      const nums = Object.keys(lessons).sort((a, b) => Number(a) - Number(b));
      if (nums.length === 0) {
        await interaction.reply({ content: "⚠️ Nenhuma aula cadastrada ainda nesse módulo.", ephemeral: true });
        return;
      }
      await interaction.reply({
        content: `📚 Aulas disponíveis em **${u.moduleKey}**: ${nums.map((n) => `**${n}**`).join(", ")}\n➡️ Use: **/aula numero: 1**`,
        ephemeral: true,
      });
      return;
    }

    if (cmd === "aula") {
      if (!u.moduleKey) {
        await interaction.reply({ content: "⚠️ Escolha um módulo primeiro: **/modulo_entrar**.", ephemeral: true });
        return;
      }
      const numero = interaction.options.getInteger("numero", true);
      const lesson = (LESSONS[u.moduleKey] || {})[numero];
      if (!lesson) {
        await interaction.reply({ content: "⚠️ Aula não encontrada nesse módulo.", ephemeral: true });
        return;
      }

      const embed = new EmbedBuilder()
        .setTitle(`📘 ${lesson.title}`)
        .setDescription(lesson.text)
        .setFooter({ text: "Depois use /quiz_iniciar no canal #quiz" });

      await interaction.reply({ embeds: [embed], ephemeral: true });
      return;
    }

    // ===================== QUIZ (CANAL TEMP) =====================
    if (cmd === "quiz_iniciar") {
      if (!u.moduleKey) {
        await interaction.reply({ content: "⚠️ Escolha um módulo primeiro: **/modulo_entrar**.", ephemeral: true });
        return;
      }

      const quizId = MODULE_TO_QUIZ_ID[u.moduleKey];
      if (!quizId) {
        await interaction.reply({ content: "⚠️ Quiz não configurado para esse módulo ainda.", ephemeral: true });
        return;
      }

      const now = Date.now();
      const prog = u.progress[u.moduleKey] || { status: "none" };

      // cooldown (se não estiver reprovado)
      if (prog.status !== "reproved" && prog.cooldownUntil && now < prog.cooldownUntil) {
        const mins = Math.ceil((prog.cooldownUntil - now) / 60000);
        await interaction.reply({
          content: `⏳ Você está em cooldown. Tente novamente em **${mins} min**.\n✅ Se staff **reprovar**, você pode refazer na hora.`,
          ephemeral: true,
        });
        return;
      }

      const quizzes = readJSONSafe(QUIZ_FILE, {});
      const baseQuestions = quizzes[quizId];
      const normalized = Array.isArray(baseQuestions) ? baseQuestions.map(normalizeTextQuestion).filter(Boolean) : [];

      if (normalized.length < 20) {
        await interaction.reply({
          content: "⚠️ Quiz inválido: precisa ter pelo menos 20 perguntas no JSON (formato {\"q\":\"...\"}).",
          ephemeral: true,
        });
        console.log("DEBUG quizId:", quizId, "normalized:", normalized.length);
        return;
      }

      const selected = shuffle(normalized).slice(0, 20);

      // precisa ser servidor
      const guild = interaction.guild;
      if (!guild) {
        await interaction.reply({ content: "❌ Isso só funciona dentro de um servidor.", ephemeral: true });
        return;
      }

      // se já tinha canal antigo salvo, tenta apagar
      if (u.session?.quizChannelId) {
        const old = await guild.channels.fetch(u.session.quizChannelId).catch(() => null);
        if (old) await old.delete("Reset canal quiz antigo").catch(() => {});
      }

      // cria canal privado
      const quizChannel = await createPrivateQuizChannel(guild, interaction.user.id, STAFF_ROLE_ID, client.user.id);

      // cria sessão
      u.session = {
        type: "text_quiz",
        moduleKey: u.moduleKey,
        quizId,
        index: 0,
        total: selected.length,
        questions: selected, // [{q}]
        answers: [], // [{q, answer}]
        startedAt: now,
        quizChannelId: quizChannel.id,
      };

      // progress
      u.progress[u.moduleKey] = {
        status: "in_progress",
        lastAttemptAt: now,
        cooldownUntil: now + QUIZ_COOLDOWN_MS,
        pendingAt: null,
        approvedAt: null,
        reprovedAt: null,
        total: selected.length,
        submissions: {},
      };

      writeJSONSafe(DATA_FILE, data);

      // avisa no #quiz com link
      await interaction.reply({
        content: `✅ Quiz iniciado! Seu canal privado foi criado: <#${quizChannel.id}>\n➡️ Vá lá e responda usando **/responder**.`,
        ephemeral: true,
      });

      // manda primeira pergunta no canal privado
      await quizChannel.send(
        `👋 <@${interaction.user.id}> **Questionário iniciado — ${u.moduleKey}**\n` +
          `📌 Responda **uma por vez** usando:\n` +
          `**/responder texto:** (sua resposta)\n\n` +
          `✅ **Pergunta 1/${u.session.total}:**\n${u.session.questions[0].q}`
      );

      return;
    }

    if (cmd === "responder") {
      if (!u.session || u.session.type !== "text_quiz") {
        await interaction.reply({ content: "⚠️ Você não tem quiz ativo. Use **/quiz_iniciar**.", ephemeral: true });
        return;
      }

      // precisa canal do quiz e responder dentro dele
      if (!u.session.quizChannelId) {
        await interaction.reply({ content: "⚠️ Seu quiz não tem canal ativo. Use **/quiz_iniciar** de novo.", ephemeral: true });
        return;
      }

      if (interaction.channelId !== u.session.quizChannelId) {
        await interaction.reply({
          content: `⚠️ Responda no seu canal de quiz: <#${u.session.quizChannelId}>`,
          ephemeral: true,
        });
        return;
      }

      const texto = interaction.options.getString("texto", true).trim();
      if (texto.length < 2) {
        await interaction.reply({ content: "⚠️ Resposta muito curta. Escreva melhor.", ephemeral: true });
        return;
      }

      const idx = u.session.index;
      const currentQ = u.session.questions[idx];
      if (!currentQ) {
        await interaction.reply({ content: "⚠️ Sessão inválida. Use **/quiz_iniciar**.", ephemeral: true });
        return;
      }

      u.session.answers.push({ q: currentQ.q, answer: texto });
      u.session.index++;

      // terminou?
      if (u.session.index >= u.session.total) {
        const guild = interaction.guild;
        const quizChannelId = u.session.quizChannelId;

        // marca pendente e salva respostas
        const mod = u.moduleKey;
        const p = u.progress[mod];
        p.status = "pending";
        p.pendingAt = Date.now();
        p.submissions.last = { submittedAt: Date.now(), answers: u.session.answers };

        // mensagem final no canal
        await interaction.reply({
          content:
            `✅ <@${interaction.user.id}> **Finalizou o questionário!**\n` +
            `⏳ Status: **PENDENTE** (aguardando correção do staff)\n\n` +
            `👮 Staff: use **/pendentes** e **/ver_respostas** para corrigir.`,
        });

        // encerra sessão e salva
        u.session = null;
        writeJSONSafe(DATA_FILE, data);

        // apaga canal depois de um tempo
        if (guild && quizChannelId) {
          setTimeout(async () => {
            const ch = await guild.channels.fetch(quizChannelId).catch(() => null);
            if (ch) await ch.delete("Quiz finalizado — canal temporário").catch(() => {});
          }, QUIZ_DELETE_DELAY_MS);
        }
        return;
      }

      writeJSONSafe(DATA_FILE, data);

      const nextQ = u.session.questions[u.session.index].q;
      await interaction.reply(
        `✅ Resposta registrada.\n\n✅ **Pergunta ${u.session.index + 1}/${u.session.total}:**\n${nextQ}\n\n➡️ Responda com **/responder texto:**`
      );
      return;
    }

    if (cmd === "nota") {
      if (!u.moduleKey) {
        await interaction.reply({ content: "⚠️ Escolha um módulo: **/modulo_entrar**.", ephemeral: true });
        return;
      }
      const prog2 = u.progress[u.moduleKey];
      if (!prog2) {
        await interaction.reply({ content: "ℹ️ Você ainda não fez quiz nesse módulo.", ephemeral: true });
        return;
      }
      const status = (prog2.status || "none").toUpperCase();
      await interaction.reply({ content: `📊 **Status em ${u.moduleKey}:** **${status}**`, ephemeral: true });
      return;
    }

    // ===================== STAFF =====================
    if (cmd === "pendentes") {
      const pend = [];
      for (const [uid, ud] of Object.entries(data.users)) {
        const prog = ud.progress || {};
        for (const [mod, p] of Object.entries(prog)) {
          if (p?.status === "pending") pend.push({ uid, mod, pendingAt: p.pendingAt || 0 });
        }
      }

      if (pend.length === 0) {
        await interaction.reply({ content: "✅ Nenhum aluno pendente.", ephemeral: true });
        return;
      }

      const text = pend
        .sort((a, b) => b.pendingAt - a.pendingAt)
        .map((p) => `• <@${p.uid}> — **${p.mod}**`)
        .join("\n");

      await interaction.reply({
        content: `⏳ **Pendentes:**\n${text}\n\n➡️ Use: **/ver_respostas aluno:**`,
        ephemeral: true,
      });
      return;
    }

    if (cmd === "ver_respostas") {
      const aluno = interaction.options.getUser("aluno", true);
      const ud = getUserData(data, aluno.id);

      const pend = Object.entries(ud.progress || {}).find(([_, p]) => p?.status === "pending");
      if (!pend) {
        await interaction.reply({ content: "⚠️ Esse aluno não está pendente em nenhum módulo.", ephemeral: true });
        return;
      }

      const [moduleKey, p] = pend;
      const submission = p?.submissions?.last;
      if (!submission || !Array.isArray(submission.answers)) {
        await interaction.reply({ content: "⚠️ Não achei respostas salvas desse aluno.", ephemeral: true });
        return;
      }

      const answers = submission.answers;
      const lines = answers.map((x, i) => {
        const ans = String(x.answer || "").replace(/\n/g, " ").slice(0, 220);
        return `**${i + 1}.** ${x.q}\n📝 ${ans}`;
      });

      const embed = new EmbedBuilder()
        .setTitle(`📄 Respostas — ${aluno.username}`)
        .setDescription(`Módulo: **${moduleKey}**\nTotal: **${answers.length}**\n\n${lines.join("\n\n")}`)
        .setFooter({ text: "Depois use /aprovar ou /reprovar" });

      await interaction.reply({ embeds: [embed], ephemeral: true });
      return;
    }

    if (cmd === "aprovar") {
      const aluno = interaction.options.getUser("aluno", true);
      const ud = getUserData(data, aluno.id);

      const pend = Object.entries(ud.progress || {}).find(([_, p]) => p?.status === "pending");
      if (!pend) {
        await interaction.reply({ content: "⚠️ Esse aluno não está pendente.", ephemeral: true });
        return;
      }

      const [moduleKey, p] = pend;
      p.status = "approved";
      p.approvedAt = Date.now();
      writeJSONSafe(DATA_FILE, data);

      await interaction.reply({ content: `✅ Aprovado: <@${aluno.id}> no módulo **${moduleKey}**.`, ephemeral: true });

      // tenta avisar por DM
      const member = await interaction.guild?.members.fetch(aluno.id).catch(() => null);
      if (member) {
        member.send(`✅ Você foi **APROVADO** no módulo **${moduleKey}**.\nUse **/nota** para ver seu status.`).catch(() => {});
      }
      return;
    }

    if (cmd === "reprovar") {
      const aluno = interaction.options.getUser("aluno", true);
      const ud = getUserData(data, aluno.id);

      const pend = Object.entries(ud.progress || {}).find(([_, p]) => p?.status === "pending");
      if (!pend) {
        await interaction.reply({ content: "⚠️ Esse aluno não está pendente.", ephemeral: true });
        return;
      }

      const [moduleKey, p] = pend;
      p.status = "reproved";
      p.reprovedAt = Date.now();
      p.cooldownUntil = 0; // libera refazer agora
      writeJSONSafe(DATA_FILE, data);

      await interaction.reply({
        content: `❌ Reprovado: <@${aluno.id}> no módulo **${moduleKey}**. Liberado para refazer.`,
        ephemeral: true,
      });

      const member = await interaction.guild?.members.fetch(aluno.id).catch(() => null);
      if (member) {
        member.send(`❌ Você foi **REPROVADO** no módulo **${moduleKey}**.\nVocê já pode refazer com **/quiz_iniciar**.`).catch(() => {});
      }
      return;
    }

    // fallback
    await interaction.reply({ content: "⚠️ Comando não reconhecido. Rode deploy-commands.js.", ephemeral: true });
  } catch (err) {
    console.error("❌ ERRO:", err);

    try {
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ content: "⚠️ Ocorreu um erro. Veja o console.", ephemeral: true });
      } else {
        await interaction.reply({ content: "⚠️ Ocorreu um erro. Veja o console.", ephemeral: true });
      }
    } catch {}
  }
});

client.login(DISCORD_TOKEN);