# Trilha IF

Sua jornada. Seu ritmo. Sua conquista. Plataforma de preparação para o IFPE.

Next.js 16 · TypeScript · Tailwind CSS · Supabase (Auth, PostgreSQL, Storage) · Vercel

## Configurar (uma vez)

1. Crie um projeto em <https://supabase.com> (região São Paulo).
2. No **SQL Editor**, execute em ordem os arquivos de `supabase/migrations/` (001 a 008).
3. Copie `.env.example` para `.env.local` e preencha com os dados de **Project Settings > API Keys**.
4. Envie o banco de questões, as imagens e os PDFs:
   ```
   npm run importar -- "C:/Users/SEU_USUARIO/Downloads"
   ```
   Depois envie os gabaritos gerados por IA: `npm run gabarito-ia`
5. Em **Authentication > URL Configuration**, defina o Site URL (`http://localhost:3000`) e adicione
   `http://localhost:3000/auth/callback` às Redirect URLs.
6. `npm run dev`, crie sua conta em <http://localhost:3000> e torne-a administradora no SQL Editor:
   ```sql
   update public.perfis set papel = 'admin'
   where id = (select id from auth.users where email = 'SEU_EMAIL');
   ```

Para testar como estudante e responsável, crie outras contas com outros e-mails.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor local |
| `npm run build` | build de produção |
| `npm run lint` | análise do código |
| `npm test` | testa o banco (migrações, importação, RLS) e as regras de negócio |
| `npm run importar -- <pasta dos PDFs>` | envia o conteúdo ao Supabase |
| `npm run gabarito-ia` | grava os gabaritos de IA e as imagens recuperadas (rodar de novo após um `importar`) |

## Publicar na Vercel

Cadastre só `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e adicione o endereço
publicado às URLs de autenticação do Supabase.

## Segurança

- RLS em todas as tabelas; cada estudante só acessa os próprios dados.
- O responsável vinculado só lê, e não vê o caderno de erros.
- Gabaritos não são legíveis por estudantes; a correção acontece no banco.
- Um responsável pode corrigir um gabarito de IA de questão que o estudante vinculado respondeu.
  A correção vale para todos os usuários: revise essa regra antes de abrir a muitas famílias.
- Ninguém se cadastra como administrador.
- O vínculo é feito pelo código que o estudante compartilha.

Backups: dependem do plano do Supabase. Confira em **Database > Backups**; no plano gratuito,
exporte periodicamente.

## Andamento

**Feito:** contas e perfis, painel, plano e Kanban semanal, conteúdos, provas como simulado
cronometrado com comparação, quizzes, revisões em 1/7/30 dias, cadernos de erros e de anotações,
cronômetro, constância, meta semanal e medalhas, relatórios do responsável, gabaritos, papéis de
usuário, instalação como app (PWA, sem modo offline).

**A fazer:** publicar na internet, recuperar senha, calendário, gestão de conteúdos e provas pelo
admin, descrição e histórico de cada assunto, desfazer vínculo pela interface.

**Plano de 52 semanas (1 ano):** em *Minha semana*, o botão cria 260 cards (5 por semana).
A semana 1 começa no dia em que o estudante clica em **Iniciar plano**. São 107 conteúdos: cada um é estudado uma vez e volta como revisão ou exercícios, mais vezes quanto
maior a prioridade. O estudante só escolhe o dia de cada card.

## Pendências do conteúdo

- Nenhum PDF trouxe gabarito: as 415 respostas foram geradas por IA (12 com confiança baixa) e
  podem conter erros. Havendo o gabarito oficial, lance em **Admin > Gabaritos**.
- 2012 e 2013 são parciais (só Matemática).
- A prioridade usa a frequência nas provas; os editais ainda não foram considerados.
