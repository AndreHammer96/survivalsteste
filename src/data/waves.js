// duration em segundos; hp multiplica a vida; types = peso de cada inimigo.
export const WAVES = {
  terrao: [
    { name: 'Aquecimento', duration: 150, interval: 1.1, max: 30, hp: 1, types: { torcedor: 8, bandeirinha: 1 } },
    { name: 'Pressão da torcida', duration: 150, interval: .8, max: 45, hp: 1.2, types: { torcedor: 5, bandeirinha: 3, arremessador: 2, jogador: 2 } },
    { name: 'Torcedor gigante', boss: 'gigante', interval: 1.4, max: 25, hp: 1.3, types: { torcedor: 5, juiz: 1, jogador: 1 } },
    { name: 'Jogo quente', duration: Infinity, interval: .45, max: 70, hp: 1.6, types: { torcedor: 4, bandeirinha: 3, arremessador: 2, seguranca: 2, juiz: 1, jogador: 2, mascote: 1 } },
    { name: 'Brutus, o Capitão', boss: 'capitao', at: 600, interval: 2, max: 18, hp: 1, types: { torcedor: 3, jogador: 1 } },
  ],
};
