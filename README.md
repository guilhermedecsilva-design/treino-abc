# Treino ABC

Ficha de musculação em três treinos por grupo muscular (A: peito, ombros e tríceps; B: costas, bíceps e deltoide posterior; C: pernas e abdômen), com animações 3D dos exercícios, registro de cargas e gráficos de evolução.

## Privacidade

- Os registros, as anotações e os dados pessoais ficam apenas no armazenamento do navegador do aparelho.
- O app não tem servidor, não usa contas, não envia dados e não carrega recursos de outros sites. A política de segurança de conteúdo (CSP) da página bloqueia qualquer conexão externa.
- Este repositório guarda só o código.

## Instalar no Android

1. Abra o endereço do app no Chrome.
2. Toque em **Instalar no celular**, no topo da página, ou no menu do Chrome em **Instalar app** / **Adicionar à tela inicial**.
3. Abra uma vez com internet; depois disso ele funciona offline.

## Backup

O histórico existe só no aparelho. Na aba **Dados**, use **Exportar backup** pelo menos uma vez por mês e guarde o arquivo fora do celular. Para restaurar ou trocar de aparelho, use **Importar backup**.

## Arquivos

- `index.html`: conteúdo da ficha e dados das animações
- `styles.css`, `app.js`: estilo e lógica
- `v3d.js`: motor 3D próprio (WebGL2), sem bibliotecas
- `ex3d.js`: poses, trajetórias e aparelhos dos 21 exercícios
- `corpo.js`: malha do corpo, derivada do MakeHuman (CC0, domínio público), com relevo e mapa de músculos próprios
- `sw.js`: funcionamento offline
- `manifest.webmanifest` e ícones: instalação

## Publicar uma versão nova

1. Troque o número da versão em `index.html` (`?v=`) e em `sw.js` (`VERSAO`).
2. Envie os arquivos para a raiz do branch `main`.
3. No celular, com internet, feche o app e abra de novo. Os registros não são apagados.

## Versões

- 1.1.0: corpo anatômico em 3D, músculo trabalhado em destaque, aparelhos modelados e vista de costas.
- 1.0.0: primeira versão.
