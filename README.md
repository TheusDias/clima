# Clima

Projeto de estudo em **TypeScript + Vite** que mostra a previsão do tempo de uma cidade.
Consome duas APIs públicas da [Open-Meteo](https://open-meteo.com/), sem necessidade de chave:

- **Geocoding**: transforma o nome da cidade em latitude/longitude.
- **Forecast**: retorna clima atual e previsão de 7 dias.

## Requisitos

- Node.js 20 ou superior
- npm 10 ou superior

## Como rodar

```powershell
npm install
npm run dev
```

O Vite mostra no terminal o endereço local (normalmente `http://localhost:5173`).

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento com hot reload |
| `npm run build` | Checagem de tipos + build de produção em `dist/` |
| `npm run preview` | Serve o build de produção localmente |
| `npm test` | Roda os testes uma vez (Vitest) |
| `npm run test:watch` | Roda os testes em modo watch |
| `npm run typecheck` | Só a checagem de tipos (`tsc --noEmit`) |

## Estrutura

```
clima/
├── index.html          # Estrutura da página
├── src/
│   ├── main.ts         # Estado da UI, eventos e renderização
│   ├── api.ts          # Tipos e chamadas às APIs (geocoding + forecast)
│   ├── weather.ts      # Regras puras: códigos do clima, unidades, vento
│   ├── weather.test.ts # Testes das regras puras
│   └── styles.css      # Estilos
└── tsconfig.json       # TypeScript em modo estrito
```

A separação é intencional: `api.ts` só fala HTTP, `weather.ts` só tem lógica pura e testável,
`main.ts` conecta os dois ao DOM.

## O que praticar aqui

- `fetch` com `async/await` e tratamento de erro de rede/HTTP.
- Tipagem de respostas de API com interfaces e `strict` ligado.
- Estados de carregamento, erro e sucesso na interface.
- Persistência simples com `localStorage`.
- Testes unitários de funções puras com Vitest.
- Build de produção com Vite.

## Próximos passos sugeridos

1. Adicionar previsão por hora.
2. Usar a geolocalização do navegador como cidade inicial.
3. Criar um backend/proxy (Node ou PHP) para esconder detalhes da API e praticar servidor.
4. Escrever testes de UI (ex.: Testing Library) e um teste de integração da API.
5. Configurar CI (GitHub Actions) rodando `typecheck`, `test` e `build`.
