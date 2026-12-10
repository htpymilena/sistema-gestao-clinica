# Modelo de Entidade-Relacionamento — Sistema de Apoio à Clínica

Conversão do diagrama original. Os nomes e tipos dos atributos foram preservados. As chaves PK e FK são indicações inferidas dos identificadores e relacionamentos.

## Entidades e atributos

### Usuario

| Atributo | Tipo | Chave |
|---|---|---|
| `id` | `UUID` | PK |
| `nome` | `String` | — |
| `email` | `String` | — |
| `senha` | `String` | — |
| `role` | `String` | — |
| `status` | `Boolean` | — |
| `dataCriacao` | `LocalDateTime` | — |

### Paciente

| Atributo | Tipo | Chave |
|---|---|---|
| `id` | `UUID` | PK |
| `nomeCompleto` | `String` | — |
| `dataNascimento` | `LocalDate` | — |
| `sexo` | `String` | — |
| `status` | `Boolean` | — |
| `dataCadastro` | `LocalDateTime` | — |

### Sessao

| Atributo | Tipo | Chave |
|---|---|---|
| `id` | `UUID` | PK |
| `pacienteId` | `UUID` | FK |
| `usuarioId` | `UUID` | FK |
| `dataHoraInicio` | `LocalDateTime` | — |
| `dataHoraFim` | `LocalDateTime` | — |
| `status` | `String` | — |

### Endereco

| Atributo | Tipo | Chave |
|---|---|---|
| `id` | `UUID` | PK |
| `pacienteId` | `UUID` | FK |
| `tituloLocal` | `String` | — |
| `cep` | `String` | — |
| `logradouro` | `String` | — |
| `numero` | `String` | — |
| `bairro` | `String` | — |
| `cidade` | `String` | — |
| `estado` | `String` | — |

### Responsavel

| Atributo | Tipo | Chave |
|---|---|---|
| `id` | `UUID` | PK |
| `pacienteId` | `UUID` | FK |
| `nomeCompleto` | `String` | — |
| `cpf` | `String` | — |
| `contato` | `String` | — |
| `parentesco` | `String` | — |

### Anamnese

| Atributo | Tipo | Chave |
|---|---|---|
| `id` | `UUID` | PK |
| `pacienteId` | `UUID` | FK |
| `escolaridade` | `String` | — |
| `tipoParto` | `String` | — |
| `intercorrencias` | `String` | — |
| `seletividadeAlimentar` | `String` | — |
| `dificuldadeRotina` | `String` | — |
| `sensibilidadeEtiquetas` | `String` | — |
| `historicoFamiliar` | `String` | — |
| `adesaoRegras` | `String` | — |
| `dataRegistro` | `LocalDateTime` | — |
| `dataUltimaAtualizacao` | `LocalDateTime` | — |

### ParecerConclusivo

| Atributo | Tipo | Chave |
|---|---|---|
| `id` | `UUID` | PK |
| `pacienteId` | `UUID` | FK |
| `corpoTexto` | `String` | — |
| `dataEmissao` | `LocalDateTime` | — |

### AnotacaoSessao

| Atributo | Tipo | Chave |
|---|---|---|
| `id` | `UUID` | PK |
| `sessaoId` | `UUID` | FK |
| `textoLivre` | `String` | — |
| `dataRegistro` | `LocalDateTime` | — |

## Relacionamentos

| Origem | Destino | Cardinalidade | Relação |
|---|---|---|---|
| Usuario | Sessao | 1 : * | conduz |
| Paciente | Sessao | 1 : * | participa |
| Paciente | Endereco | 1 : 1..* | possui |
| Paciente | Responsavel | 1 : 1..* | possui |
| Paciente | Anamnese | 1 : 1 | possui |
| Paciente | ParecerConclusivo | 1 : * | possui |
| Sessao | AnotacaoSessao | 1 : 0..1 | gera |

## Diagrama Mermaid

```mermaid
erDiagram
    Usuario ||--o{ Sessao : conduz
    Paciente ||--o{ Sessao : participa
    Paciente ||--|{ Endereco : possui
    Paciente ||--|{ Responsavel : possui
    Paciente ||--|| Anamnese : possui
    Paciente ||--o{ ParecerConclusivo : possui
    Sessao ||--o| AnotacaoSessao : gera
    Usuario {
        UUID id PK
        String nome
        String email
        String senha
        String role
        Boolean status
        LocalDateTime dataCriacao
    }
    Paciente {
        UUID id PK
        String nomeCompleto
        LocalDate dataNascimento
        String sexo
        Boolean status
        LocalDateTime dataCadastro
    }
    Sessao {
        UUID id PK
        UUID pacienteId FK
        UUID usuarioId FK
        LocalDateTime dataHoraInicio
        LocalDateTime dataHoraFim
        String status
    }
    Endereco {
        UUID id PK
        UUID pacienteId FK
        String tituloLocal
        String cep
        String logradouro
        String numero
        String bairro
        String cidade
        String estado
    }
    Responsavel {
        UUID id PK
        UUID pacienteId FK
        String nomeCompleto
        String cpf
        String contato
        String parentesco
    }
    Anamnese {
        UUID id PK
        UUID pacienteId FK
        String escolaridade
        String tipoParto
        String intercorrencias
        String seletividadeAlimentar
        String dificuldadeRotina
        String sensibilidadeEtiquetas
        String historicoFamiliar
        String adesaoRegras
        LocalDateTime dataRegistro
        LocalDateTime dataUltimaAtualizacao
    }
    ParecerConclusivo {
        UUID id PK
        UUID pacienteId FK
        String corpoTexto
        LocalDateTime dataEmissao
    }
    AnotacaoSessao {
        UUID id PK
        UUID sessaoId FK
        String textoLivre
        LocalDateTime dataRegistro
    }
```

**Nota:** a cardinalidade `*` foi representada como zero ou muitos no Mermaid. Nenhuma entidade adicional foi criada.
