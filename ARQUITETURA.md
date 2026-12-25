# Arquitetura
ES modules + Canvas 2D, sem dependências, passo fixo de 60 Hz. `src/main.js` monta os
sistemas, que se comunicam pelo `EventBus`; objetos frequentes usam `Pool`.

| Pasta | Conteúdo |
|---|---|
| data | personagens, inimigos, ondas, mapas, dificuldades, habilidades, melhorias |
| core, input, camera, player, maps | base do jogo |
| combat, skills, enemies, boss, waves, infinite | partida |
| progression, items | XP, nível, itens |
| save, ui, audio | persistência, menu e tradução, som |

Para expandir: novo inimigo, chefe, habilidade combinada (`requires`) ou personagem é uma
entrada em `src/data`; textos em inglês ficam em `src/ui/i18n.js`.
