// Lista única de tecnologias, do carrossel de Habilidades e das tags de stack.
// icon: nome no Devicon. white e bright: ícone escuro, clareado no fundo escuro.
// tag: classe de cor da tag, quando difere do ícone. aliases: outros rótulos.

// Tecnologias do carrossel, na ordem em que aparecem: linguagens, frontend,
// backend, IA e automação, dados, infraestrutura e versionamento. As listas
// data-stack da página seguem a mesma ordem.
export const skills = [
  { name: 'JavaScript', icon: 'javascript' },
  { name: 'TypeScript', icon: 'typescript' },
  { name: 'Python', icon: 'python' },
  { name: 'Rust', icon: 'rust', white: true },
  { name: 'React', icon: 'react' },
  { name: 'Vue.js', icon: 'vuejs', aliases: ['Vue'] },
  { name: 'CSS', icon: 'css3' },
  { name: 'SCSS', icon: 'sass' },
  { name: 'Streamlit', icon: 'streamlit' },
  { name: 'Node.js', icon: 'nodejs' },
  { name: 'Express', icon: 'express', white: true },
  { name: 'FastAPI', icon: 'fastapi' },
  { name: 'Flask', icon: 'flask', white: true },
  { name: 'Claude Code', icon: 'claude' },
  { name: 'N8N', icon: 'n8n', aliases: ['n8n'] },
  { name: 'PostgreSQL', icon: 'postgresql' },
  { name: 'Redis', icon: 'redis' },
  { name: 'Supabase', icon: 'supabase' },
  { name: 'AWS', icon: 'amazonwebservices', tag: 'aws', white: true },
  { name: 'Docker', icon: 'docker' },
  { name: 'Git', icon: 'git' },
  { name: 'GitHub', icon: 'github', white: true },
];

// Aparecem só nas tags, fora do carrossel.
const tagOnly = [
  { name: 'C', icon: 'c' },
  { name: 'Java', icon: 'java', bright: true },
  { name: 'Haskell', icon: 'haskell', bright: true },
  { name: 'MQTT', tag: 'mqtt' },
];

export const technologies = [...skills, ...tagOnly];
