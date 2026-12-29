# Gaveta da bagunça

Ferramentas pequenas num site só: https://nfekted.github.io/gaveta-da-bagunca/

```sh
npm install
npm run dev     # http://localhost:5173
npm test
npm run build   # gera dist/
```

## Publicar

No GitHub, em **Settings → Pages → Source**, escolha **GitHub Actions**. Cada push na `main` publica o site.

## Criar um treco novo

1. Crie `nome-do-treco/index.html` e o código em `src/nome-do-treco/`. O build acha a pasta sozinho.
2. Coloque um link `.projeto` para ele na gaveta, em `index.html`. Projetos de outros repositórios entram do mesmo jeito, com o endereço completo.

## Bingo

Os áudios ficam em `public/bingo/audio/` (`inicio`, `metade` e `1` a `99`), gravados com a ElevenLabs.
As regras estão em `src/bingo/regras.js`.

## Amigo secreto

Não há servidor. Cada link carrega nome e lista de quem foi tirado, compactados e cifrados (PBKDF2 + AES-GCM)
com a senha de 4 números dessa pessoa. São só 10 mil combinações: serve contra curiosidade, não contra ataque.
Se mudar o formato em `src/amigo-secreto/cofre.js`, troque o número de versão e continue lendo o antigo.
