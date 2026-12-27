# Mapa do Site — Foco em Dia

> Arquitetura definida a partir do `briefing.md` e das 3 telas de referência do projeto. O site terá **quatro páginas navegáveis independentes**, conectadas por navegação consistente.

## 1. Estrutura global

```text
index.html        → HOME (Visão geral dos 3 pilares + Sem propagandas)
planejamento.html → PLANEJAMENTO E CICLO (Metas, horas disponíveis e gráficos)
revisoes.html     → REVISÃO DE ESTUDOS (Revisão espaçada e revisão semanal)
desempenho.html   → EXERCÍCIOS E DESEMPENHO (Histórico, taxa de acertos e tipo de estudo)
```

> As quatro páginas são **documentos navegáveis independentes**, mantendo Header, Footer e identidade visual consistentes.

### Navegação principal
- Início (`index.html`)
- Planejamento (`planejamento.html`)
- Revisões (`revisoes.html`)
- Desempenho (`desempenho.html`)
- CTA destacado: **Começar agora**

### Elementos globais reutilizáveis
- Header (logotipo, menu desktop/mobile e CTA)
- Cards de funcionalidade (com ícone colorido + título + descrição curta)
- Selo/bloco de destaque **Sem propagandas**
- Cards de métricas e gráficos de progresso
- Footer consistente com links rápidos

---

## 2. Detalhamento por página

### Página 1 — Home (`index.html`)
1. **Função da página:** Apresentar rapidamente a plataforma, mostrar os três pacotes de funcionalidades das imagens de referência e reforçar o foco sem propagandas.
2. **Principais seções:**
   - **Header** (global)
   - **Hero:** headline focada em aprovação e organização, subtítulo curto e CTAs (`Começar agora` e `Ver recursos`).
   - **Os 3 pilares do acompanhamento:** cards levando para Planejamento + Ciclo, Revisão de Estudos e Registro de Exercícios + Tipo de Estudo.
   - **Destaque "Sem propagandas":** bloco reforçando concentração total sem anúncios.
   - **Prévia visual do progresso:** resumo de gráficos, revisões e taxa de acertos.
   - **CTA final:** convite para iniciar o planejamento.
   - **Footer** (global)
3. **Informação que deve aparecer:** proposta de valor completa, os 3 pilares e o diferencial sem anúncios.
4. **Ação esperada do visitante:** navegar para um dos módulos (`Planejamento`, `Revisões` ou `Desempenho`).

---

### Página 2 — Planejamento e Ciclo (`planejamento.html`)
1. **Função da página:** Detalhar e demonstrar como o estudante monta suas metas com as horas disponíveis, usa o Ciclo de Estudos e acompanha seu progresso em gráficos.
2. **Principais seções:**
   - **Header** (global)
   - **Cabeçalho da página:** `Planejamento de Estudos + Ciclo de Estudos`.
   - **Planeje suas metas:** bloco explicativo + simulação de horas disponíveis por semana.
   - **Construa seu conhecimento (Ciclo de Estudos):** visualização das matérias alternadas para evitar o tédio.
   - **Acompanhe seu progresso:** barras/gráficos claros mostrando o avanço em cada meta.
   - **Banner "Incluído gratuitamente: Sem propagandas".**
   - **Footer** (global)
3. **Informação que deve aparecer:** horas disponíveis, sequência de matérias no ciclo e metas visuais.
4. **Ação esperada do visitante:** entender o ciclo e seguir para configurar suas revisões.

---

### Página 3 — Revisão de Estudos (`revisoes.html`)
1. **Função da página:** Apresentar o agendamento automático de revisões para evitar a curva do esquecimento.
2. **Principais seções:**
   - **Header** (global)
   - **Cabeçalho da página:** `Revisão de Estudos`.
   - **Dificuldades para lembrar?:** explicação do agendamento automático contra a curva do esquecimento.
   - **Revisões espaçadas:** cards/configuração de intervalos (1 dia, 1 semana, 30 dias...).
   - **Revisão semanal (ex.: todos os sábados):** destaque para quem prefere reservar um dia específico da semana só para revisar.
   - **Agenda de revisões (exemplo):** lista demonstrativa de conteúdos pendentes.
   - **Banner "Incluído gratuitamente: Sem propagandas".**
   - **Footer** (global)
3. **Informação que deve aparecer:** intervalos de revisão, opção de revisão aos sábados e lista de itens a revisar.
4. **Ação esperada do visitante:** visualizar como não esquecer o conteúdo estudado e acessar o módulo de desempenho.

---

### Página 4 — Exercícios e Desempenho (`desempenho.html`)
1. **Função da página:** Apresentar o histórico de resolução de exercícios, a taxa de acertos e a comparação por tipo de estudo.
2. **Principais seções:**
   - **Header** (global)
   - **Cabeçalho da página:** `Registro de Exercícios + Tipo de Estudos`.
   - **Registre seus exercícios:** resumo do histórico (quantidade de questões e acertos registrados ao final do estudo).
   - **Acompanhe seu desempenho:** indicador visual da taxa de acertos ao longo do tempo.
   - **Compare sua rotina de estudos:** distribuição entre Apostila, Exercícios e Revisão.
   - **Banner "Incluído gratuitamente: Sem propagandas".**
   - **Footer** (global)
3. **Informação que deve aparecer:** quantidade de exercícios, acertos, taxa percentual e divisão por tipo de estudo (com dados de exemplo).
4. **Ação esperada do visitante:** analisar seu desempenho rumo à aprovação.