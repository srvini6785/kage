# Kage no seu servidor de teste

Feito por Marcos Vinicius. Apoio e direcionamento: SVR Company.

## 1. Abrir o painel sem conectar o Discord

Use Node.js 22.13 ou superior da série 22, ou Node 24. Abra o PowerShell na pasta que contém package.json. Execute `npm ci` e depois `npm run demo`. Acesse http://127.0.0.1:3040. A indicação **Demonstração** identifica os dados locais. Teste a importação de um JSON no construtor. Confira a prévia, corrija os campos destacados e aplique ao rascunho. Aplicar ao rascunho não publica no servidor. Encerre com Ctrl+C antes de iniciar o serviço integrado.

## 2. Preparar uma instalação isolada

Use uma aplicação Discord e um banco de homologação separados de produção. No [portal do Discord](https://discord.com/developers/applications), selecione a aplicação e configure a instalação no servidor com os escopos `bot` e `applications.commands`. Conceda apenas as permissões dos módulos em teste. Mantenha Administrador desmarcado. Para o login do painel, autorize a URL de retorno exata em OAuth2. O login usa `identify` e `guilds`.

Copie .env.example para .env somente se ainda não existir um arquivo de configuração. Preencha no computador do serviço. Não envie o arquivo ao GitHub ou ao suporte.

| Variável | Como escolher |
| --- | --- |
| DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, DISCORD_TOKEN | ID, segredo OAuth2 e token do bot da mesma aplicação |
| PUBLIC_ORIGIN, PORT | Para uso local, http://127.0.0.1:3040 sem barra final e porta 3040 |
| DISCORD_REDIRECT_URI | http://127.0.0.1:3040/auth/callback no teste local. Mantenha host, porta e caminho iguais ao cadastro OAuth2 |
| DISCORD_GUILD_ID | ID do servidor de teste |
| KAGE_OWNER_USER_ID | ID pessoal do proprietário da plataforma. Sem ele, /owner fica restrito e ninguém recebe acesso |
| MONGO_URI | Conexão do banco de teste com nome do banco definido |
| SESSION_SECRET, SESSION_ENCRYPTION_KEY | Dois segredos aleatórios diferentes com pelo menos 32 caracteres cada |

Para hospedagem, mantenha um processo Node persistente com acesso ao MongoDB e ao Gateway. Use HTTPS na origem pública e no retorno OAuth2. Configure os [intents do Gateway](https://docs.discord.com/developers/events/gateway) de acordo com os recursos habilitados. Confira ENABLE_GUILD_MEMBERS e ENABLE_MESSAGE_CONTENT no serviço e no portal quando o módulo exigir esses eventos. Reinicie o processo após mudar o ambiente.

## 3. Verificar a comunicação

1. Execute `npm run doctor`, `npm run staging-check` e `npm run migrate -- --dry-run`. Interrompa em caso de falha e confira o destino antes de autorizar qualquer gravação.
2. Com a aplicação de teste autorizada, execute `npm start`. Esse processo inicia bot, fila, agenda e painel juntos. Em outro terminal, `npm run staging-check -- --online --http` consulta Discord, MongoDB, /health e /ready.
3. Entre pelo Discord, escolha o servidor de teste e confira /status. O proprietário autenticado pode abrir /owner para consultar versão, conexão, latência e fila. Uma fila desconhecida não significa fila vazia.
4. Anote o modo e a versão anteriores. Selecione um módulo compatível com observação, salve em **Observação** e confira a nova versão. Se /kage já estiver registrado nesse servidor, compare o resultado. Atualize a página e verifique a persistência após reiniciar o processo de teste.
5. Confira um segundo servidor autorizado para verificar o isolamento. Restaure o modo anterior e registre apenas versão, horário, resultado e referência do erro. Não inclua dados de membros ou segredos.

A confirmação de leitura indica que o processo do bot validou aquela versão. Para verificar um efeito específico, confira também pausa global, permissões do canal, cargo do bot, intents e histórico. Qualquer moderação exige prévia, confirmação e revalidação. Não registre comandos globais para fazer esse diagnóstico.

## Se algo der errado

| Sintoma | Próximo passo |
| --- | --- |
| O painel diz que salvou e não conseguiu confirmar | Atualize e confira a versão antes de salvar de novo |
| O bot mostra um modo anterior | Compare servidor, aplicação e banco, confira /owner e verifique se há outra instância com código antigo |
| O canal de logs foi recusado | Escolha um canal privado onde o bot possa ver e enviar mensagens |
| O formulário indica um cargo ou categoria removido | Reabra o painel para atualizar a lista e escolha um recurso existente |
| O login volta ao início | Confira a origem, o retorno OAuth2 e o HTTPS. Evite alternar localhost e 127.0.0.1 |
| A operação aparece como desconhecida | Confira o histórico e o estado do servidor antes de repetir qualquer efeito |

## Rotação de credenciais de sessão

Para preservar as sessões existentes, fixe SESSION_STORE_KEY no valor **já usado pelo armazenamento** antes de trocar as outras chaves. Até configurar essa variável, o armazenamento usa SESSION_ENCRYPTION_KEY ou, em desenvolvimento, SESSION_SECRET. A troca direta da chave do armazenamento exige novo login.

No gerenciador de segredos, coloque os valores em uso em SESSION_PREVIOUS_SECRET e SESSION_PREVIOUS_ENCRYPTION_KEY e instale novos valores ativos, diferentes entre si. Reinicie as instâncias com a mesma configuração. Novas assinaturas e cifras usam somente os valores ativos. As chaves anteriores permitem a transição para leitura. Após a duração máxima da sessão, remova as anteriores e reinicie. Num incidente com chave comprometida, remova a chave antiga imediatamente e revogue as sessões afetadas.

Planos de efeito usam uma subchave separada e assinatura sobre identidade, servidor, operador, versão, prazo e conteúdo. Planos antigos sem assinatura e prévias de antes da rotação da chave ativa precisam de uma nova prévia e confirmação.
