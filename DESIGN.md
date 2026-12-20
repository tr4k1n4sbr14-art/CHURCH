# Família Igreja — identidade e interface

Este sistema reúne a mesma comunidade em um só lugar. A identidade pertence à Família Igreja: preservar a logo transparente, o nome e a fotografia original do templo.

## Cores e tipografia

| Uso | Cor |
| --- | --- |
| Azul da marca | `#05a3d3` |
| Laranja da marca | `#f5680b` |
| Amarelo da marca | `#d7b92b` |
| Ação principal com texto branco | `#087c9f` |
| Texto principal | `#183443` |
| Texto secundário | `#526f7f` |
| Fundo | `#f3f7f9` |
| Menu lateral | `#0b1b25` |

Manrope nos títulos e DM Sans no conteúdo. Usar hierarquia clara, texto legível e contraste AA para texto e ações. A leitura bíblica pode usar Georgia para distinguir o texto de reflexão dos controles.

## Organização

Menu por categoria e ministério; as funções de cada ministério ficam na lateral. O dashboard prioriza compromissos e decisões pessoais. Cultos, contribuições e ações solidárias permanecem em Comunidade. A busca global mostra os mesmos destinos permitidos pelo menu e usa apenas dados já disponíveis para a conta.

Espaçamento consistente, superfícies brancas, controles confortáveis e cabeçalhos com uma ação principal. Botões dizem o que fazem. Estados vazios explicam o próximo passo. Cadastros mantêm ministério, cargo e função no contexto da pessoa.

## Interação

Modo claro/escuro disponível no cabeçalho e na entrada. A escolha é lembrada neste navegador; a primeira abertura acompanha a preferência do aparelho. O tema altera superfícies e texto, preservando os arquivos da logo, foto e cores da marca. Tokens semânticos têm fallback para as cores claras originais.

No cadastro de escalas, apresentar primeiro título, ministério, evento e início, seguidos da equipe. Campos complementares ficam em “Horários, local e orientações”. Na edição, abrir essa seção quando já houver informações adicionais. Manter salvar rascunho e publicar como ações explícitas.

Modais de edição e confirmação ficam à frente dos detalhes. Conter o foco no diálogo ativo, restaurar o foco ao fechar e permitir Escape. Não remover confirmação de exclusão, validações nem permissões para simplificar uma tarefa.

Movimento curto em resposta à interação, com transform/opacity, sem efeitos contínuos ou WebGL. Respeitar `prefers-reduced-motion`. A interface deve responder durante o carregamento; módulos secundários são separados e podem ser antecipados ao receber foco ou hover, sem buscar dados privados de outro usuário.

## Celular

Validar em 390 px e desktop. Formulários com entradas de 16 px, filtros empilhados, barra inferior com área segura, rolagem própria em quadros e tabelas, sem rolagem horizontal do documento. Não ocultar funções necessárias para caber na tela. Evitar que cabeçalhos ou rodapés cubram os campos e botões.

## Referências

Princípios adaptados ao produto, com implementação original: Web Interface Guidelines, React Best Practices, UI UX Pro Max, Frontend Design, Taste Skill e Awesome DESIGN.md. Uiverse, React Bits e Motion Primitives servem como referência de controles e movimento discreto. Não copiar marcas, telas pagas ou dependências de geração externa para o aplicativo.
