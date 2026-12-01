// Slides do carrossel de projetos (destaques + outros), usados pela ilha React e pelo texto da seção.
export const WORKS_EVENT = 'works:change';

/** Converte destaques e outros projetos em slides com o mesmo formato. */
export function buildSlides(destaques, outros) {
  const principais = destaques.map((p) => ({
    nome: p.nome, categoria: p.categoria, resumo: p.resumo, stack: p.stack, numeros: p.numeros ?? [],
    imagem: p.imagens?.principal ?? null, codigoPrivado: p.codigoPrivado, repositorio: p.repositorio, site: p.site, aviso: p.aviso,
  }));
  const extras = outros.map((p) => ({
    nome: p.nome, categoria: 'Outro projeto', resumo: p.descricao, stack: p.stack, numeros: [],
    imagem: p.imagem ? { src: p.imagem, alt: `Página inicial do projeto ${p.nome}` } : null,
    codigoPrivado: false, repositorio: p.repositorio, site: p.site, aviso: '',
  }));
  return [...principais, ...extras];
}
