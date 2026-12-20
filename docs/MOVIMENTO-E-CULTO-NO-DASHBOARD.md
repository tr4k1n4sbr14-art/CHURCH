# Movimento e culto no dashboard

O botão de aparência mantém os dois símbolos montados e alterna sua opacidade, rotação e escala enquanto o indicador desliza. A pedido do usuário, o deslizamento e a rotação duram 650 ms e a mudança de opacidade dura 450 ms, com aceleração gradual para que o movimento seja perceptível. A transição pode ser interrompida por outro clique. Foi removida a configuração do provedor que desativava as transições durante a mudança de tema. A preferência persistente e a inicialização de tema continuam no next-themes já existente.

Menu, sobreposições, foco e ações receberam feedback discreto, sem nova dependência. Movimentos usam transform/opacity, preservam navegação imediata e são desativados por `prefers-reduced-motion`. Logo e cores da igreja permanecem intactas.

No dashboard de todos os cargos aparece “Hoje é dia de culto” quando há um evento geral do tipo Culto cadastrado para o dia. Nome, horário de Água Boa (America/Cuiaba), endereço disponível e botão Ver cultos vêm dos eventos que a conta já pode consultar. Não são exibidos eventos internos de ministério, removidos ou com data inválida, e o aviso não afirma que uma transmissão está ao vivo. Não há nova consulta de rede para mostrar o destaque.

O dia é atualizado a cada minuto enquanto a página estiver visível e ao retornar ao app. Cultos do mesmo dia são ordenados por horário. A agenda semanal existente continua responsável por cadastrar Quarta Profética e Domingo de Adoração; não foi criado um segundo calendário.

Testes: dia de quarta/domingo, horário local versus UTC, retorno após o início do culto, virada do dia, eventos internos e removidos, múltiplos cultos e renderização do aviso. Teste unitário dos handlers reais do botão nas duas direções, estado acessível, permanência dos ícones para crossfade e regressões de tema, contraste, formulário e permissões.

Limite: a ferramenta de navegador falhou ao iniciar nesta entrega. A revisão visual interativa e a medição de animações em dispositivo físico permanecem pendentes; os resultados descritos são de testes automatizados e compilação.
