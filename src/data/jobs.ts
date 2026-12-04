import type { AreaId } from "./content";

/**
 * Vagas do mercado: estágios em tecnologia em Petrolina e remotos.
 *
 * São FICTÍCIAS: empresas, bolsas e anúncios foram inventados para demonstrar o FacMap (filtros, salvar,
 * "Analisar com meu perfil"). A tela avisa isso ao aluno e não há candidatura.
 *
 * O `id` fica guardado nas vagas salvas da conta (`/saved-jobs/mercado/{id}`): não troque o de uma vaga
 * que já existe. As habilidades de cada vaga saem do texto, pelas palavras-chave de JOB_SKILLS.
 */

export type JobMode = "presencial" | "hibrido" | "remoto";

export type MarketJob = {
  id: string;
  title: string;
  company: string;
  about: string;
  mode: JobMode;
  /** Onde se trabalha; nas remotas, a cidade da sede da empresa. */
  city: string;
  /** Áreas da vaga, a principal primeiro (dá a cor do card). Usadas no filtro e no "combina com seu perfil". */
  areas: AreaId[];
  hours: 20 | 30;
  stipend: number;
  /** Publicada há quantos dias: a data acompanha o dia de hoje, para a lista não "envelhecer". */
  daysAgo: number;
  summary: string;
  activities: string[];
  requirements: string[];
  extras: string[];
};

export const JOB_MODES: Record<JobMode, { label: string; badge: "green" | "orange" | "cyan" }> = {
  presencial: { label: "Presencial", badge: "green" },
  hibrido: { label: "Híbrido", badge: "orange" },
  remoto: { label: "Remoto", badge: "cyan" },
};

/** "Petrolina, PE" ou "Remoto · sede em Recife, PE". */
export const jobPlace = (job: MarketJob) => (job.mode === "remoto" ? `Remoto · sede em ${job.city}` : job.city);

/** "R$ 1.200" (sem centavos). */
export const formatStipend = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Texto completo da vaga: é onde se procuram as habilidades e o que vai para o "Analisar vaga". */
export const jobText = (job: MarketJob) =>
  [
    job.title,
    job.summary,
    `Atividades: ${job.activities.join("; ")}.`,
    `Requisitos: ${job.requirements.join("; ")}.`,
    `Diferenciais: ${job.extras.join("; ")}.`,
  ].join("\n\n");

const JUREMAL = "Software house de Petrolina que cria sistemas para o comércio e os serviços do Vale do São Francisco.";

export const MARKET_JOBS: MarketJob[] = [
  // ─── Petrolina ───
  {
    id: "web-juremal",
    title: "Estágio em Desenvolvimento Web",
    company: "Juremal Software",
    about: JUREMAL,
    mode: "hibrido",
    city: "Petrolina, PE",
    areas: ["dev"],
    hours: 20,
    stipend: 1000,
    daysAgo: 2,
    summary:
      "Apoio ao time que mantém os sites e o painel de pedidos dos clientes. Você trabalha em dupla com um desenvolvedor e participa das reuniões de planejamento.",
    activities: [
      "Criar e ajustar telas com HTML, CSS e JavaScript",
      "Corrigir pequenos bugs no front-end em React",
      "Versionar o código com Git e abrir pull requests para revisão",
    ],
    requirements: [
      "Cursando Ciência da Computação ou área afim, a partir do 3º período",
      "Noções de HTML, CSS e JavaScript",
      "Disponibilidade de 4 horas por dia, à tarde",
    ],
    extras: ["Ter um projeto pessoal publicado no GitHub", "Conhecer React"],
  },
  {
    id: "dados-ribeira",
    title: "Estágio em Análise de Dados",
    company: "Ribeira Agrodados",
    about: "Startup de Petrolina que ajuda produtores irrigados a acompanhar o consumo de água e a produtividade das lavouras.",
    mode: "presencial",
    city: "Petrolina, PE",
    areas: ["data"],
    hours: 30,
    stipend: 1200,
    daysAgo: 5,
    summary:
      "Você vai organizar os dados que chegam dos sensores das fazendas e transformar esses números em relatórios que os produtores entendam.",
    activities: [
      "Limpar e cruzar dados de sensores com Python e pandas",
      "Escrever consultas SQL no banco de dados da empresa",
      "Montar planilhas e gráficos para os relatórios mensais",
    ],
    requirements: [
      "Cursando Ciência da Computação, Estatística ou área afim, a partir do 4º período",
      "Lógica de programação e noções de Python",
      "Usar Excel ou Google Sheets no dia a dia",
    ],
    extras: ["Conhecer Power BI", "Interesse por agricultura irrigada"],
  },
  {
    id: "suporte-aroeira",
    title: "Estágio em Suporte de TI",
    company: "Colégio Aroeira",
    about: "Escola particular de Petrolina, da educação infantil ao ensino médio, com dois laboratórios de informática.",
    mode: "presencial",
    city: "Petrolina, PE",
    areas: ["infra"],
    hours: 30,
    stipend: 900,
    daysAgo: 1,
    summary:
      "Apoio à equipe de TI no atendimento a professores e funcionários e na manutenção dos laboratórios de informática. Boa vaga para quem está no começo do curso.",
    activities: [
      "Atender chamados de help desk e resolver problemas de computadores e impressoras",
      "Instalar e atualizar programas nos laboratórios",
      "Ajudar a organizar a rede da escola e o Wi-Fi das salas",
    ],
    requirements: [
      "Cursando Ciência da Computação ou curso técnico em informática, a partir do 1º período",
      "Gostar de lidar com pessoas",
      "Noções de hardware e de Windows",
    ],
    extras: ["Já ter instalado Linux", "Conhecer o básico de redes (IP, DNS e DHCP)"],
  },
  {
    id: "redes-opuntia",
    title: "Estágio em Redes e Infraestrutura",
    company: "Opuntia Telecom",
    about: "Provedor de internet por fibra óptica com clientes em Petrolina, Juazeiro e cidades vizinhas.",
    mode: "presencial",
    city: "Petrolina, PE",
    areas: ["infra"],
    hours: 30,
    stipend: 1100,
    daysAgo: 9,
    summary:
      "Acompanhe o time de engenharia na configuração e no monitoramento da rede que leva internet a milhares de casas da região.",
    activities: [
      "Configurar roteadores e switches com a supervisão de um técnico",
      "Monitorar a rede e registrar quedas e lentidões",
      "Documentar a infraestrutura dos pontos de presença",
    ],
    requirements: [
      "Cursando Ciência da Computação, Redes de Computadores ou área afim, a partir do 3º período",
      "Conhecer o modelo TCP/IP",
      "Noções de Linux e de terminal",
    ],
    extras: ["Curso de redes (CCNA ou MikroTik)", "Carteira de motorista categoria B"],
  },
  {
    id: "mobile-umbuzeiro",
    title: "Estágio em Desenvolvimento Mobile",
    company: "Umbuzeiro Apps",
    about: "Estúdio de Petrolina que desenvolve aplicativos de delivery e de agendamento para negócios da cidade.",
    mode: "hibrido",
    city: "Petrolina, PE",
    areas: ["dev"],
    hours: 20,
    stipend: 1000,
    daysAgo: 12,
    summary:
      "Ajude a construir o novo aplicativo de agendamento de um grupo de salões de beleza da cidade, do protótipo até a publicação nas lojas.",
    activities: [
      "Desenvolver telas em Flutter a partir do protótipo no Figma",
      "Integrar o aplicativo com a API REST do back-end",
      "Conferir o app em aparelhos Android e iOS antes de cada versão",
    ],
    requirements: [
      "Cursando Ciência da Computação a partir do 4º período",
      "Lógica de programação e orientação a objetos",
      "Interesse por desenvolvimento mobile",
    ],
    extras: ["Ter feito algum app, mesmo de estudo", "Conhecer Git"],
  },
  {
    id: "bi-fruticampo",
    title: "Estágio em Business Intelligence",
    company: "Fruticampo Exportadora",
    about: "Exportadora de uva e manga do Vale do São Francisco, com packing house em Petrolina.",
    mode: "presencial",
    city: "Petrolina, PE",
    areas: ["data"],
    hours: 30,
    stipend: 1200,
    daysAgo: 16,
    summary:
      "Apoio à área de planejamento na criação de relatórios sobre colheita, embarques e qualidade das frutas exportadas.",
    activities: [
      "Atualizar os dashboards de produção no Power BI",
      "Extrair dados do sistema de gestão com consultas SQL",
      "Acompanhar os indicadores de embarque com a equipe de logística",
    ],
    requirements: [
      "Cursando Ciência da Computação, Administração ou Engenharia de Produção, a partir do 3º período",
      "Excel intermediário (tabela dinâmica e PROCV)",
      "Boa comunicação",
    ],
    extras: ["Inglês para leitura", "Conhecer Python"],
  },
  {
    id: "seguranca-pindorama",
    title: "Estágio em Segurança da Informação",
    company: "Pindorama Contabilidade Digital",
    about: "Escritório de contabilidade de Petrolina que atende mais de 300 empresas e guarda os documentos fiscais de todas elas.",
    mode: "hibrido",
    city: "Petrolina, PE",
    areas: ["sec"],
    hours: 20,
    stipend: 950,
    daysAgo: 7,
    summary:
      "Ajude o escritório a se adequar à LGPD e a proteger os dados dos clientes, junto com o analista de TI.",
    activities: [
      "Revisar quem tem acesso a cada pasta e sistema (controle de acesso)",
      "Ativar a autenticação em dois fatores (MFA) nas contas da equipe",
      "Montar um treinamento curto sobre golpes de phishing para os funcionários",
    ],
    requirements: [
      "Cursando Ciência da Computação ou área afim, a partir do 4º período",
      "Interesse por segurança da informação",
      "Organização para documentar processos",
    ],
    extras: ["Conhecer a LGPD", "Noções de firewall e antivírus"],
  },
  {
    id: "backend-navegante",
    title: "Estágio em Back-end (Python)",
    company: "Navegante Logística",
    about: "Transportadora de Petrolina especializada em cargas refrigeradas para os portos do Nordeste.",
    mode: "hibrido",
    city: "Petrolina, PE",
    areas: ["dev"],
    hours: 30,
    stipend: 1300,
    daysAgo: 21,
    summary:
      "Entre no time que mantém o sistema de rastreio das cargas e as integrações com clientes e motoristas.",
    activities: [
      "Criar e manter rotas de API com Python e FastAPI",
      "Escrever consultas no PostgreSQL",
      "Subir o ambiente de desenvolvimento com Docker",
    ],
    requirements: [
      "Cursando Ciência da Computação a partir do 5º período",
      "Programação em Python",
      "Noções de banco de dados relacional",
    ],
    extras: ["Conhecer Git", "Já ter feito uma API, mesmo de estudo"],
  },
  {
    id: "qa-juremal",
    title: "Estágio em Testes de Software (QA)",
    company: "Juremal Software",
    about: JUREMAL,
    mode: "presencial",
    city: "Petrolina, PE",
    areas: ["dev"],
    hours: 20,
    stipend: 1000,
    daysAgo: 28,
    summary:
      "Ajude a garantir que cada versão nova dos sistemas chegue aos clientes sem erros, escrevendo roteiros de teste e automatizando os principais.",
    activities: [
      "Escrever casos de teste a partir das tarefas do time",
      "Automatizar testes de tela com Cypress",
      "Registrar bugs com os passos para reproduzir",
    ],
    requirements: [
      "Cursando Ciência da Computação ou área afim, a partir do 2º período",
      "Atenção a detalhes",
      "Noções de JavaScript",
    ],
    extras: ["Conhecer Jest ou outra ferramenta de testes", "Saber usar Git"],
  },

  // ─── Remotas ───
  {
    id: "frontend-quintal",
    title: "Estágio em Front-end (React)",
    company: "Quintal Digital",
    about: "Edtech com sede em Recife que cria plataformas de reforço escolar para escolas públicas.",
    mode: "remoto",
    city: "Recife, PE",
    areas: ["dev"],
    hours: 30,
    stipend: 1500,
    daysAgo: 3,
    summary:
      "Trabalhe 100% remoto no time que constrói a plataforma usada por mais de 40 mil alunos do ensino fundamental.",
    activities: [
      "Desenvolver componentes em React com TypeScript",
      "Deixar as telas acessíveis e responsivas com CSS",
      "Revisar pull requests dos colegas no GitHub",
    ],
    requirements: [
      "Cursando Ciência da Computação a partir do 4º período",
      "HTML, CSS e JavaScript",
      "Computador e internet estáveis para trabalhar de casa",
    ],
    extras: ["Ter um portfólio online", "Conhecer testes com Jest"],
  },
  {
    id: "dados-algarobia",
    title: "Estágio em Ciência de Dados",
    company: "Algarobia Analytics",
    about: "Consultoria de dados com sede em Salvador que atende lojas e supermercados do Nordeste.",
    mode: "remoto",
    city: "Salvador, BA",
    areas: ["data"],
    hours: 30,
    stipend: 1600,
    daysAgo: 6,
    summary:
      "Ajude a construir modelos que preveem a procura por produtos nos supermercados, para reduzir o desperdício e a falta nas prateleiras.",
    activities: [
      "Explorar dados de vendas com Python, pandas e Jupyter",
      "Treinar e avaliar modelos preditivos com scikit-learn",
      "Apresentar os resultados em gráficos para os clientes",
    ],
    requirements: [
      "Cursando Ciência da Computação ou Estatística, a partir do 5º período",
      "Python e SQL básicos",
      "Noções de estatística",
    ],
    extras: ["Já ter participado de uma competição no Kaggle", "Inglês para leitura de documentação"],
  },
  {
    id: "cloud-cumaru",
    title: "Estágio em Cloud e DevOps",
    company: "Cumaru Cloud",
    about: "Empresa de Fortaleza que cuida da infraestrutura em nuvem de lojas virtuais e startups.",
    mode: "remoto",
    city: "Fortaleza, CE",
    areas: ["infra"],
    hours: 30,
    stipend: 1700,
    daysAgo: 10,
    summary:
      "Aprenda na prática a manter aplicações no ar: automatize publicações, acompanhe custos e ajude a responder a alertas.",
    activities: [
      "Criar e ajustar pipelines de CI/CD",
      "Empacotar aplicações com Docker",
      "Criar recursos na AWS com Terraform, sempre com revisão de alguém do time",
    ],
    requirements: [
      "Cursando Ciência da Computação a partir do 5º período",
      "Linux e terminal no dia a dia",
      "Noções de redes (DNS e HTTP)",
    ],
    extras: ["Certificação AWS Cloud Practitioner", "Conhecer Git"],
  },
  {
    id: "pentest-facheiro",
    title: "Estágio em Segurança Ofensiva (Pentest)",
    company: "Facheiro Segurança Digital",
    about: "Empresa de João Pessoa especializada em pentest e auditorias de segurança.",
    mode: "remoto",
    city: "João Pessoa, PB",
    areas: ["sec"],
    hours: 20,
    stipend: 1400,
    daysAgo: 14,
    summary:
      "Acompanhe os analistas nos projetos de pentest dos clientes e ajude a escrever os relatórios com as vulnerabilidades encontradas.",
    activities: [
      "Rodar varreduras em ambientes de laboratório e de clientes que autorizaram o trabalho",
      "Validar vulnerabilidades do OWASP Top 10 em aplicações web",
      "Escrever relatórios com os riscos e as recomendações",
    ],
    requirements: [
      "Cursando Ciência da Computação a partir do 5º período",
      "Linux e terminal",
      "Saber como funcionam o HTTP e as redes",
    ],
    extras: ["Participar de CTFs", "Conhecer Burp Suite ou Nmap"],
  },
  {
    id: "java-sanhaco",
    title: "Estágio em Back-end (Java)",
    company: "Sanhaço Pagamentos",
    about: "Fintech de São Paulo que oferece maquininha e conta digital para pequenos negócios.",
    mode: "remoto",
    city: "São Paulo, SP",
    areas: ["dev"],
    hours: 30,
    stipend: 1800,
    daysAgo: 19,
    summary:
      "Faça parte do time que cuida do extrato e das notificações da conta digital, com a mentoria de um desenvolvedor sênior.",
    activities: [
      "Desenvolver APIs REST com Java e Spring Boot",
      "Escrever testes automatizados para cada alteração",
      "Investigar erros com a ajuda dos logs",
    ],
    requirements: [
      "Cursando Ciência da Computação a partir do 4º período",
      "Orientação a objetos com Java ou C#",
      "Noções de SQL",
    ],
    extras: ["Conhecer Git", "Inglês intermediário"],
  },
  {
    id: "soc-caroa",
    title: "Estágio em Monitoramento de Segurança (SOC)",
    company: "Caroá Monitoramento",
    about: "Centro de operações de segurança de Natal que monitora as redes de hospitais e indústrias.",
    mode: "remoto",
    city: "Natal, RN",
    areas: ["sec", "infra"],
    hours: 30,
    stipend: 1300,
    daysAgo: 24,
    summary:
      "Faça parte do time do SOC que acompanha alertas de segurança 24 horas por dia. O estágio é em horário comercial.",
    activities: [
      "Analisar alertas no SIEM e separar os falsos positivos",
      "Abrir e acompanhar chamados de incidentes",
      "Atualizar regras de firewall com a supervisão de um analista",
    ],
    requirements: [
      "Cursando Ciência da Computação ou Redes de Computadores, a partir do 3º período",
      "Noções de redes e de Linux",
      "Disponibilidade das 8h às 14h",
    ],
    extras: ["Certificação Security+ ou curso de segurança", "Inglês para leitura"],
  },
  {
    id: "fullstack-pedeserra",
    title: "Estágio em Desenvolvimento Full Stack",
    company: "Pé de Serra Studio",
    about: "Estúdio de software de Campina Grande que cria lojas virtuais e sistemas de reserva para pousadas.",
    mode: "remoto",
    city: "Campina Grande, PB",
    areas: ["dev"],
    hours: 20,
    stipend: 1200,
    daysAgo: 33,
    summary: "Ajude a criar e manter as lojas virtuais dos clientes, do banco de dados até a tela.",
    activities: [
      "Desenvolver telas em React e rotas em Node.js",
      "Modelar coleções no MongoDB",
      "Publicar as alterações com Git",
    ],
    requirements: [
      "Cursando Ciência da Computação a partir do 3º período",
      "JavaScript",
      "Noções de banco de dados",
    ],
    extras: ["Conhecer TypeScript", "Ter um projeto pessoal publicado"],
  },
];
