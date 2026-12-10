# Protótipo web — Sistema de Apoio à Clínica

Descrição textual das três telas do protótipo original. As cores são descritas visualmente, sem definição de códigos hexadecimais não fornecidos no PDF.

## 1. Tela de login (página 1)

### Layout

- Tela dividida em duas colunas.
- Coluna esquerda com fundo azul-escuro, identificação da clínica (ícone C, `[Nome da Clínica]` e subtítulo “Sistema de apoio”).
- Coluna direita com fundo rosado claro e cartão de autenticação com cantos arredondados, sombra e cabeçalho lilás.

### Conteúdo institucional

**Agenda, cadastro e prontuário em um só lugar.**

Entre com a sua conta de funcionário. Cada perfil vê só o que precisa para o seu trabalho.

| Perfil | Descrição |
|---|---|
| Secretária | Cadastro de pacientes e agenda |
| Doutora | Prontuário, sessões e pareceres |
| Administração | Contas de acesso |

Rodapé: “Os dados dos pacientes ficam guardados na máquina da clínica.”

### Formulário de autenticação

- Cabeçalho: Acesso de funcionários (ícone de cadeado).
- Título: Entrar no sistema.
- Orientação: Use o e-mail e a senha cadastradas pela administração.
- Campo E-mail, exemplo `nome@clinica.com`.
- Campo Senha, com caracteres ocultos e botão **Mostrar**.
- Botão principal **Entrar**, em azul-escuro.
- Aviso: Esqueceu a senha? A redefinição é feita pela administração. Procure um responsável e use a nova senha no próximo acesso.

## 2. Tela de agenda (página 2)

### Layout e navegação

- Menu lateral azul-escuro com identificação da clínica e ícones de navegação.
- Itens: Agenda (selecionado), Pacientes e Pareceres.
- Rodapé lateral: Dra. [nome], iniciais DR, Perfil: Doutora e Sair do sistema.
- Área principal com título **Agenda**, fundo cinza-claro, calendário central e painel de avisos à direita.

### Controles da agenda

- Navegação: período anterior, Hoje, próximo período.
- Modos de visualização: Dia, Semana e Mês.
- Botões: + Marcar sessão e Definir disponibilidade.

### Legenda de status

| Status | Cor visual |
|---|---|
| Agendada | Rosa/lilás |
| Realizada | Verde |
| Falta | Amarelo |
| Cancelada | Vermelho |

### Exemplo de calendário semanal

| Horário | Seg 19 | Ter 20 | Qua 21 | Qui 22 | Sex 23 |
|---|---|---|---|---|---|
| 8:00 | Ana B. (avaliativa, realizada) | | | Lia C. (interventiva, falta) | |
| 9:00 | | | | | Davi M. (interventiva, agendada) |
| 10:00 | | Theo L. (interventiva, cancelada) | | | |

### Painel de avisos

- Cabeçalho: AVISOS, com contador 1.
- Mensagem: A sessão de Theo Lima de terça às 10h foi cancelada pela recepção.
- Ações: **Marcar nova data** e **Dispensar aviso**.

## 3. Tela de parecer conclusivo (página 3)

### Layout e navegação

- Menu lateral azul-escuro com Agenda, Pacientes e Pareceres (selecionado).
- Rodapé lateral: Dra. [Nome], Perfil: Doutora e Sair do sistema.
- Área principal com fundo azul-acinzentado claro e cartões brancos.
- Caminho de navegação: Pareceres > Davi M. > Novo parecer.
- Título: Parecer Conclusivo.
- Subtítulo: Davi M. · nascido em 02/09/2017.
- Ações superiores: **Exportar PDF** e **Salvar**.

### Editor do parecer

- Cabeçalho: TEXTO DO PARECER e indicador Rascunho.
- Aviso: Este texto fica separado das anotações de rotina. Ao exportar, o sistema aplica o cabeçalho padrão da clínica.
- Rótulo: Redija o parecer (texto livre).
- Área de texto ampla com placeholder “Escreva aqui o parecer conclusivo do ciclo de acompanhamento...”.
- Texto livre, sem limite de caracteres, com contador (0 caracteres no exemplo).

### Contexto do parecer

| Campo | Valor de exemplo |
|---|---|
| Paciente | Davi M. |
| Data de nascimento | 02/09/2017 |
| Documento | Parecer conclusivo |

### Sobre a exportação

- **Cabeçalho da clínica:** o PDF recebe automaticamente o cabeçalho padrão da clínica.
- **Apenas o parecer:** as anotações de rotina não fazem parte deste documento.
- **Revise antes de exportar:** confira o texto e os dados do paciente antes de gerar o PDF.
- Aviso de confidencialidade: Documento clínico confidencial. Compartilhe apenas com pessoas autorizadas.

### Barra inferior

- Indicador: Rascunho ainda não salvo.
- Botões: **Salvar parecer** e **Salvar e exportar PDF**.

## Observação de escopo

O PDF apresenta apenas as três telas descritas. A tela de pacientes aparece como item de navegação, mas não é detalhada no protótipo. Esta conversão não acrescenta telas nem altera os requisitos originais.
