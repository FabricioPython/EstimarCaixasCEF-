# 📦 Estimador de Caixas — Documentos

Aplicação web **mobile-first** desenvolvida em **Node.js puro** (sem dependências externas) para estimar rapidamente quantas **caixas** e **fardos (pacotes de 20 caixas)** devem ser levados em coletas e remoções de documentos em agências e escritórios.

---

## ✨ Principais Funcionalidades

- **Fluxo otimizado para celular em campo:** botão fixo **+ Adicionar Objeto**, seletor visual em *bottom sheet* com as fotos reais dos móveis e ajuste imediato de ocupação direto no card.
- **Busca instantânea de agências por CGC:** base com **231 agências (RJ)** com autocomplete inteligente por número do CGC (com ou sem zeros à esquerda), nome da agência ou município, exibindo **CGC, Nome da Agência e Endereço formatado**.
- **Cálculo em tempo real de Caixas e Fardos:**
  - Soma automática de todos os objetos com animações e barra proporcional por categoria.
  - Conversão automática em **fardos de 20 caixas**, sempre arredondando para cima (`Math.ceil(totalCaixas / 20)`).
  - Arredondamento para cima do total de caixas quando houver fração `,5` (ex.: número ímpar de Caixas Box), exibindo também o cálculo exato logo abaixo.
- **Catálogo Visual & Descrições Persistentes:** aba dedicada com fotos ampliáveis (lightbox), tabela de equivalência de cada item e campo de **Descrição do objeto** com salvamento automático no servidor (`data/catalog.json`).
- **Identificação por item e duplicação:** adicione sala/setor em cada objeto, multiplique unidades iguais (`1x`, `2x`...) ou duplique itens com um toque.
- **Exportação pronta para WhatsApp e Impressão:** botão **Copiar** gera um checklist formatado com agência, CGC, endereço, lista de objetos, total de caixas e total de fardos; botão **Imprimir** gera uma folha limpa otimizada para impressão/PDF.
- **Persistência automática:** tanto as descrições do catálogo quanto a estimativa atual (incluindo a agência selecionada) ficam salvas em JSON no servidor e espelhadas no `localStorage`.

---

## 🧮 Regras de Cálculo

### Objetos por nível de ocupação (%)

| Objeto | Categoria | 100% | 75% | 50% | 25% |
| --- | --- | :---: | :---: | :---: | :---: |
| **Armário de trilho** | Armários | 15 cx | 9 cx | 6 cx | 3 cx |
| **Armário de nicho** | Armários | 12 cx | 9 cx | 6 cx | 3 cx |
| **Armário pequeno** | Armários | 6 cx | — | 3 cx | — |
| **Armário de FAA** | Armários | 10 cx | 7 cx | 5 cx | 2 cx |
| **Gaveteiro 4 gavetas** | Gaveteiros | 12 cx | 9 cx | 6 cx | 3 cx |
| **Gaveteiro 6 gavetas** | Gaveteiros | 12 cx | 9 cx | 6 cx | 3 cx |
| **Estantes com caixas** | Estantes | 15 cx | 12 cx | 7 cx | 4 cx |

### Objetos por quantidade

| Objeto | Categoria | Regra de cálculo |
| --- | --- | --- |
| **Caixas Box** | Caixas | Sempre divide a quantidade por **2** (`quantidade ÷ 2`) |
| **Margem de segurança** | Extras | Valor unitário fixo de **20 caixas** (`unidades × 20`) |

### Totais finais

- **Total de caixas para levar:** `Math.ceil(somaExataDeCaixas)`
- **Total de fardos (pacotes de 20):** `totalCaixas > 0 ? Math.ceil(totalCaixas / 20) : 0`

---

## 🗂️ Estrutura do Projeto

```text
Estimador/
├── server.js                          # Servidor HTTP Node.js + APIs REST (execução local)
├── vercel.json                        # Configuração de deploy estático na Vercel (public/)
├── .vercelignore                      # Impede a Vercel de detectar server.js como função
├── package.json                       # Scripts e metadados do projeto
├── README.md                          # Documentação do projeto
├── data/
│   └── estimate.json                  # Estimativa local salva automaticamente (ignorado no Git)
└── public/
    ├── index.html                     # Estrutura HTML semântica e acessível
    ├── styles.css                     # Estilos mobile-first, efeitos, animações e modo impressão
    ├── app.js                         # Lógica de cálculo, busca por CGC, UI e persistência
    ├── data/
    │   ├── catalog.json               # Catálogo de objetos, regras de caixas e descrições
    │   └── agencias.json              # Base de 231 agências (CGC, Nome, Logradouro, Município, UF...)
    ├── images/                        # Fotos dos 8 móveis e caixas (servidas direto em /images/)
    └── icons/
        └── margem-seguranca.svg       # Ícone vetorial 3D de caixa (+20) para Margem de segurança
```

---

## 🚀 Como Executar

### Pré-requisitos
- **Node.js 18 ou superior** (não é necessário rodar `npm install`, pois o projeto utiliza apenas módulos nativos do Node.js: `http`, `fs`, `path` e `os`).

### Iniciando o servidor

```bash
cd C:\Users\opropriofabricio\Documents\Estimador
npm start
```

Para desenvolvimento com reinício automático ao alterar o `server.js`:

```bash
npm run dev
```

Para rodar em outra porta (padrão: `3000`):

```powershell
$env:PORT=8080; npm start
```

### Acessando pelo Computador ou Celular

Ao iniciar, o terminal exibe automaticamente os endereços locais:

- **Computador:** `http://localhost:3000`
- **Celular (na mesma rede Wi-Fi):** `http://<IP-LOCAL-DA-MAQUINA>:3000`

> **Dica:** no Windows, caso o celular não conecte via Wi-Fi, verifique se o Firewall do Windows permite conexões de entrada para o Node.js na rede privada.

---

## 🔌 Endpoints da API

| Método | Rota | Descrição |
| :---: | --- | --- |
| `GET` | `/api/catalog` | Retorna a lista completa de objetos, regras de cálculo e descrições |
| `PUT` | `/api/catalog/:id/description` | Atualiza e persiste a descrição de um objeto em `data/catalog.json` |
| `GET` | `/api/agencias` | Retorna a lista completa de agências cadastradas em `data/agencias.json` |
| `GET` | `/api/estimate` | Carrega a estimativa atual (agência selecionada, título e itens) |
| `PUT` | `/api/estimate` | Salva a estimativa atual em `data/estimate.json` |
| `GET` | `/images/:arquivo` | Serve as fotos `.jpeg` da raiz do diretório com cache HTTP |

---

## 🛠️ Personalização

- **Editar descrições dos objetos:** acesse a aba **Catálogo** diretamente na interface web — cada alteração é salva automaticamente em `data/catalog.json`.
- **Adicionar ou alterar objetos/valores:** edite `data/catalog.json` seguindo os modos suportados (`"percentage"`, `"divide"` ou `"unit"`).
- **Atualizar base de agências:** substitua ou edite os registros em `data/agencias.json` mantendo as chaves `CGC`, `Nome`, `Logradouro`, `Municipio` e `UF`.

---

## 📄 Licença

Uso interno / operacional.
