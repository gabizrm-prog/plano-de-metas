/* ==========================================================
   Estrutura do plano + dados iniciais (vindos da planilha
   "Plano de Desenvolvimento Estruturado 2026-2031").
   Depois do primeiro acesso, o app salva tudo no navegador
   (localStorage) e passa a usar a versão salva.
   ========================================================== */

const STATUS = {
  todo:   { label: "a fazer",      cls: "st--todo" },
  doing:  { label: "em andamento", cls: "st--doing" },
  done:   { label: "concluída",    cls: "st--done" },
  paused: { label: "pausada",      cls: "st--paused" }
};

const SEED = {
  owner: "Gabriela Ramos",
  agenda: [
    { id: "seed-planejar", title: "Planejar a semana", date: "2026-12-07", start: "08:00", end: "08:30", cat: "tarefa", repeat: "weekly",
      notes: "Da meta de Organização: planejar a semana de forma estruturada e acompanhar / fechar os pontos." }
  ],
  sections: [
    {
      id: "visao", num: 1, icon: "🔭", title: "Visão de Futuro",
      kicker: "quem eu quero ser daqui a alguns anos",
      layout: "qa",
      fields: [
        { key: "pergunta", label: "Reflexão", type: "text", title: true },
        { key: "resposta", label: "Minha resposta", type: "textarea" }
      ],
      rows: [
        { pergunta: "Que tipo de profissional quero ser?", resposta: "Uma profissional qualificada e capaz de enfrentar qualquer desafio." },
        { pergunta: "Como quero ser reconhecida?", resposta: "Quero ser reconhecida pela minha capacidade de enfrentar desafios." },
        { pergunta: "O que desejo que meus gestores digam sobre mim?", resposta: "Que eu sou uma pessoa competente e excepcional." },
        { pergunta: "Quais valores nunca abrirei mão?", resposta: "Transparência, respeito às pessoas e qualidade de vida." },
        { pergunta: "Que legado quero construir?", resposta: "Quero trazer soluções relevantes." }
      ]
    },
    {
      id: "carreira", num: 2, icon: "🧗", title: "Plano de Carreira",
      kicker: "um degrau por ano, de 2027 a 2032",
      layout: "timeline", hasStatus: true,
      fields: [
        { key: "ano", label: "Ano", type: "text" },
        { key: "cargo", label: "Cargo / momento", type: "text", title: true },
        { key: "objetivos", label: "Objetivos", type: "textarea" },
        { key: "entregas", label: "O que preciso entregar", type: "textarea" },
        { key: "evidencia", label: "Como saberei que evoluí", type: "textarea" }
      ],
      rows: [
        { ano: "2027", cargo: "Assistente de projetos", status: "doing",
          objetivos: "Ser efetiva na empresa onde eu esteja fazendo estágio ou em outra aderente ao meu perfil.",
          entregas: "Projetos diferenciados ou novas soluções que impactem a empresa.",
          evidencia: "Feedbacks formais de evolução e a promoção." },
        { ano: "2028", cargo: "Analista Jr", status: "todo" },
        { ano: "2029", cargo: "Analista Pl", status: "todo" },
        { ano: "2030", cargo: "Analista Sr", status: "todo",
          objetivos: "Migrar para uma empresa de capital aberto ou uma empresa americana (OpenAI, Google, Meta, Anthropic)." },
        { ano: "2031", cargo: "Consultora", status: "todo" },
        { ano: "2032", cargo: "Coordenação de Projetos", status: "todo" }
      ]
    },
    {
      id: "tecnicas", num: 3, icon: "🛠️", title: "Competências Técnicas",
      kicker: "onde estou hoje e onde quero chegar (1 a 5)",
      layout: "skills", hasStatus: true,
      fields: [
        { key: "competencia", label: "Competência", type: "text", title: true },
        { key: "atual", label: "Nível atual", type: "level" },
        { key: "desejado", label: "Nível desejado", type: "level" },
        { key: "como", label: "Como vou desenvolver", type: "textarea" },
        { key: "prazo", label: "Prazo", type: "text" }
      ],
      rows: [
        { competencia: "IA", atual: 4, desejado: 5, como: "Estudo contínuo conforme o avanço da tecnologia.", prazo: "2027", status: "doing" },
        { competencia: "Power BI", atual: 3, desejado: 5, como: "Fazer cursos gratuitos de BI.", prazo: "2027", status: "todo" },
        { competencia: "Gestão de Projetos", atual: 2, desejado: 5, como: "Cursos de Gestão de Projetos.", prazo: "2027", status: "todo" },
        { competencia: "Visão de negócios ampliada", atual: 2, desejado: 5, como: "Estudo e vivência contínua nos negócios.", prazo: "2028", status: "doing" },
        { competencia: "Metodologias Ágeis (Scrum, Kanban)", atual: 1, desejado: 4, como: "Fazer cursos rápidos e iniciar pós-graduação em Gestão de Projetos no 2º semestre, com ferramentas ágeis.", prazo: "2028", status: "todo" },
        { competencia: "Ferramentas de Gestão (Jira, Monday, Trello)", atual: 2, desejado: 4, como: "Fazer cursos online.", prazo: "2027", status: "todo" },
        { competencia: "Base técnica de TI — Infraestrutura de nuvem", atual: 3, desejado: 4, como: "Cursos do SENAC da AWS.", prazo: "2026 / 2027", status: "doing" },
        { competencia: "Governança de Dados de TI", atual: 1, desejado: 4, como: "Cursos e troca com as áreas internas de TI.", prazo: "2028", status: "todo" }
      ]
    },
    {
      id: "comportamentais", num: 4, icon: "💬", title: "Competências Comportamentais",
      kicker: "o jeito como eu trabalho com as pessoas",
      layout: "skills", hasStatus: true,
      fields: [
        { key: "competencia", label: "Competência", type: "text", title: true },
        { key: "atual", label: "Hoje", type: "level" },
        { key: "desejado", label: "Onde quero chegar", type: "level" },
        { key: "como", label: "Como vou praticar", type: "textarea" },
        { key: "obs", label: "Observações", type: "textarea" }
      ],
      rows: [
        { competencia: "Comunicação", atual: 2, desejado: 4, como: "Curso de oratória até 2028.", status: "todo" },
        { competencia: "Relacionamento", atual: 3, desejado: 5, como: "Praticar uma postura mais assertiva e madura, na fala e no posicionamento estratégico.", status: "doing" },
        { competencia: "Organização", atual: 2, desejado: 4, como: "Toda segunda-feira fazer o planejamento da semana de forma estruturada e acompanhar / fechar os pontos da semana.", status: "doing" },
        { competencia: "Proatividade", atual: 3, desejado: 5, como: "Apoiar de forma consistente pares e líderes, principalmente em entregas estratégicas.", status: "doing" },
        { competencia: "Pensamento Analítico", atual: 2, desejado: 4, como: "Planejar as atividades / entregas do início ao fim da cadeia (end-to-end): entender o negócio, navegar nas áreas e olhar o impacto.", status: "todo" },
        { competencia: "Inteligência Emocional", atual: 2, desejado: 5, como: "Ter mentores no meu plano (posicionamento, técnico) e continuar as sessões de forma recorrente.", status: "doing" },
        { competencia: "Liderança / Influência", atual: 1, desejado: 4, como: "Conduzir projetos, trazendo as pessoas certas para perto e navegando nas áreas.", status: "todo" },
        { competencia: "Negociação", atual: 3, desejado: 5, como: "Cursos de negociação e prática no dia a dia.", status: "todo" },
        { competencia: "Gestão do Tempo", atual: 3, desejado: 5, como: "Compromissos em agenda, combinado = entregue, mapeamento dos projetos com tempo para cada etapa, reports do andamento e alinhamento claro no início do projeto.", status: "doing" }
      ]
    },
    {
      id: "fora", num: 5, icon: "🌱", title: "Fora da Empresa",
      kicker: "desenvolvimento além do trabalho",
      layout: "cards", hasStatus: true,
      fields: [
        { key: "tema", label: "Tema", type: "text", badge: true },
        { key: "atividade", label: "Atividade", type: "text", title: true },
        { key: "quando", label: "Quando", type: "text" },
        { key: "como", label: "Como", type: "text" },
        { key: "frequencia", label: "Frequência", type: "text" },
        { key: "resultado", label: "Resultado esperado", type: "textarea" }
      ],
      rows: [
        { tema: "Terapia", atividade: "Fazer terapia para trabalhar questões pessoais", quando: "Iniciar em abril/2027", como: "Buscar psicóloga", frequencia: "Semanal", resultado: "Libertação de emoções negativas e perdão.", status: "todo" },
        { tema: "Projetos próprios", atividade: "Voltar a fazer circo e dança", quando: "2029", como: "Fábrica de Cultura", frequencia: "Semanal", resultado: "Relacionamento e fortalecimento emocional.", status: "todo" },
        { tema: "GitHub", atividade: "Aumentar projetos", quando: "2026 / 2027", como: "Curso online", frequencia: "Um projeto nas férias", resultado: "Aumentar experiência.", status: "doing" },
        { tema: "LinkedIn", atividade: "Publicar temas de TI de forma contínua", quando: "Contínuo", como: "Com uso de IA", frequencia: "2 vezes por semana", resultado: "Aumentar a rede do LinkedIn.", status: "todo" },
        { tema: "LinkedIn", atividade: "Fazer novas conexões toda semana", quando: "Contínuo", como: "Com uso de IA", frequencia: "2 vezes por semana", resultado: "Aumentar a rede do LinkedIn.", status: "todo" },
        { tema: "Idiomas", atividade: "Avançar firme na leitura, escrita e conversação", quando: "Contínuo", como: "Professor particular e IA", frequencia: "Diário", resultado: "Curso particular e estudos com IA para nível C2 em 2029.", status: "doing" },
        { tema: "Eventos", atividade: "Participar de eventos do Google", quando: "Contínuo", como: "Convite", frequencia: "Semestral / anual", resultado: "Networking e oficinas de aprendizado.", status: "todo" },
        { tema: "Voluntariado", atividade: "Sem planejamento neste momento", status: "paused" },
        { tema: "Mentorias", atividade: "Sem planejamento neste momento", status: "paused" },
        { tema: "Certificações", atividade: "Gestão de projetos, metodologias", quando: "A partir de 2027", frequencia: "Anual", resultado: "Abrir portas para novas oportunidades / posições.", status: "todo" }
      ]
    },
    {
      id: "projetos", num: 6, icon: "🏡", title: "Projetos Pessoais",
      kicker: "conquistas da vida fora do crachá",
      layout: "cards", hasStatus: true,
      fields: [
        { key: "projeto", label: "Projeto", type: "text", title: true },
        { key: "objetivo", label: "Objetivo", type: "textarea" },
        { key: "competencia", label: "Competência desenvolvida", type: "text" },
        { key: "data", label: "Data", type: "text" }
      ],
      rows: [
        { projeto: "Construir independência de moradia", objetivo: "Ter o meu próprio lugar.", competencia: "Gestão financeira", data: "2º semestre 2027", status: "todo" },
        { projeto: "Tirar a carteira de motorista", objetivo: "Ter a carteira de habilitação.", competencia: "Autonomia", data: "Janeiro / 2027", status: "todo" },
        { projeto: "Aquisição / financiamento do apartamento", status: "todo" }
      ]
    },
    {
      id: "networking", num: 7, icon: "🤝", title: "Networking",
      kicker: "pessoas com quem quero aprender",
      layout: "cards",
      fields: [
        { key: "pessoa", label: "Pessoa", type: "text", title: true },
        { key: "empresa", label: "Empresa / área", type: "text", badge: true },
        { key: "aprender", label: "O que posso aprender", type: "textarea" },
        { key: "plano", label: "Plano de relacionamento", type: "textarea" }
      ],
      rows: []
    },
    {
      id: "marca", num: 8, icon: "✨", title: "Marca Profissional",
      kicker: "como quero que me enxerguem",
      layout: "qa",
      fields: [
        { key: "pergunta", label: "Pergunta", type: "text", title: true },
        { key: "resposta", label: "Resposta", type: "textarea" },
        { key: "acao", label: "O que vou fazer para estruturar minha marca", type: "textarea" },
        { key: "quando", label: "Quando", type: "text" }
      ],
      rows: [
        { pergunta: "Quero ser conhecida como alguém que…", resposta: "Confiável, determinada, organizada e que ajuda as pessoas." },
        { pergunta: "Minha maior característica profissional será…", resposta: "Disciplina, organização e capacidade analítica." },
        { pergunta: "As pessoas confiarão em mim porque…" },
        { pergunta: "Meu diferencial será…" },
        { pergunta: "Meus valores inegociáveis são…" }
      ]
    },
    {
      id: "financeiro", num: 9, icon: "💰", title: "Planejamento Financeiro",
      kicker: "cada sonho com prazo e valor",
      layout: "money", hasStatus: true,
      fields: [
        { key: "objetivo", label: "Objetivo", type: "text", title: true },
        { key: "prazo", label: "Prazo", type: "text" },
        { key: "valor", label: "Valor (R$)", type: "number" },
        { key: "guardado", label: "Já guardado (R$)", type: "number" }
      ],
      rows: [
        { objetivo: "Reserva de emergência", status: "todo" },
        { objetivo: "Notebook", status: "todo" },
        { objetivo: "Curso", status: "todo" },
        { objetivo: "Certificação", status: "todo" },
        { objetivo: "Viagem", status: "todo" },
        { objetivo: "Investimentos", status: "todo" },
        { objetivo: "Pós-graduação", status: "todo" },
        { objetivo: "Apartamento", status: "todo" }
      ]
    },
    {
      id: "aprendizagem", num: 10, icon: "📚", title: "Aprendizagem Contínua",
      kicker: "livros e cursos que estou fazendo",
      layout: "cards", hasStatus: true,
      fields: [
        { key: "titulo", label: "Livro / curso", type: "text", title: true },
        { key: "inicio", label: "Início", type: "text" },
        { key: "conclusao", label: "Conclusão", type: "text" },
        { key: "aprendizado", label: "Principal aprendizado", type: "textarea" },
        { key: "aplicabilidade", label: "Aplicabilidade", type: "textarea" }
      ],
      rows: []
    },
    {
      id: "conselho", num: 11, icon: "🧭", title: "Conselho Consultivo",
      kicker: "quem me orienta na carreira",
      layout: "cards",
      fields: [
        { key: "nome", label: "Nome", type: "text", title: true },
        { key: "papel", label: "Papel", type: "text", badge: true },
        { key: "contato", label: "Contato / telefone", type: "text" },
        { key: "linkedin", label: "LinkedIn", type: "url" },
        { key: "aprender", label: "O que quero aprender", type: "textarea" },
        { key: "aplicar", label: "Onde preciso aplicar", type: "textarea" },
        { key: "frequencia", label: "Frequência", type: "text" }
      ],
      rows: [
        { nome: "Cida Terci", papel: "Mentora de carreira", linkedin: "https://www.linkedin.com/in/cida-terci" }
      ]
    },
    {
      id: "dashboard", num: 12, icon: "📊", title: "Dashboard da Carreira",
      kicker: "meta do ano × resultado",
      layout: "dash",
      fields: [
        { key: "indicador", label: "Indicador", type: "text", title: true },
        { key: "meta", label: "Meta anual", type: "number" },
        { key: "resultado", label: "Resultado", type: "number" },
        { key: "ganho", label: "Ganho gerado para mim / aprendizado", type: "textarea" }
      ],
      rows: [
        { indicador: "Cursos concluídos" },
        { indicador: "Livros lidos" },
        { indicador: "Eventos" },
        { indicador: "Novos contatos" },
        { indicador: "Projetos" },
        { indicador: "Publicações no LinkedIn" },
        { indicador: "Feedbacks" },
        { indicador: "Certificações" }
      ]
    },
    {
      id: "revisao", num: 13, icon: "🔁", title: "Revisão Semestral",
      kicker: "parar, olhar para trás e ajustar a rota",
      layout: "qa",
      fields: [
        { key: "pergunta", label: "Pergunta", type: "text", title: true },
        { key: "resposta", label: "Resposta", type: "textarea" },
        { key: "diferente", label: "O que posso fazer de diferente", type: "textarea" }
      ],
      rows: [
        { pergunta: "3 maiores conquistas" },
        { pergunta: "O que não saiu como planejado?" },
        { pergunta: "O que aprendi?" },
        { pergunta: "Quais competências evoluíram?" },
        { pergunta: "Quais relacionamentos construí?" },
        { pergunta: "O que vou ajustar para o próximo semestre?" }
      ]
    }
  ]
};
