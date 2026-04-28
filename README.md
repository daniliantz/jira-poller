# Jira Poller

Локальная Node.js + TypeScript утилита, которая берет первую Jira-задачу по JQL:

```text
status = "To Do" AND labels = "ai-agent" ORDER BY created ASC
```

Дальше она переводит задачу в `In Progress`, создает ветку в целевом git-репозитории, запускает Codex CLI, коммитит изменения, пушит ветку, создает draft PR в GitHub, оставляет ссылку в Jira и переводит задачу в `In Review`.

GitHub CLI (`gh`) не нужен. Jira и GitHub работают по токенам из локального `.env`; Codex используется через установленный и залогиненный Codex CLI.

## Требования

- Node.js `22+`
- установленный Codex CLI
- Jira API token для пользователя с правами читать задачи, менять статусы и оставлять комментарии
- GitHub token с правами `Contents: Read and write` и `Pull requests: Read and write`
- целевой проект должен быть git-репозиторием

## Запуск По Шагам

### 1. Установите зависимости

```bash
cd jira-poller
npm install
```

### 2. Создайте локальный `.env`

```bash
cp .env.example .env
```

Заполните значения:

```env
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_EMAIL=you@example.com
JIRA_API_TOKEN=your-jira-api-token

PROJECT_DIR=../PROJECT_NAME

GITHUB_TOKEN=your-github-token
GITHUB_REPO=owner/repo
```

`PROJECT_DIR` — путь до репозитория, в котором Codex будет менять код.

`GITHUB_REPO` — GitHub-репозиторий в формате `owner/repo`, куда будет пушиться ветка и где будет создан draft PR.

### 3. Авторизуйте Codex CLI

```bash
npm run codex:login
npm run codex:login:status
```

Если удобнее device flow:

```bash
npm run codex:login:device
```

### 4. Проверьте целевой git-репозиторий

```bash
cd ../PROJECT_NAME
git status
git branch --show-current
git remote -v
```

Перед запуском `git status` должен быть чистым. Утилита остановится, если в `PROJECT_DIR` есть незакоммиченные изменения.

### 5. Соберите утилиту

```bash
cd ../jira-poller
npm run build
```

### 6. Запустите проверки

```bash
npm test
```

### 7. Запустите один проход

```bash
npm run once
```

Один проход ищет одну подходящую Jira-задачу и выполняет полный цикл: Jira status, ветка, Codex, commit, push, draft PR, Jira comment, перевод в `In Review`.

### 8. Запустите постоянный polling

```bash
npm start
```

В этом режиме утилита проверяет Jira раз в 120 секунд.

## Что Делает Утилита

1. Ищет первую Jira-задачу по встроенному JQL.
2. Проверяет чистый git worktree в `PROJECT_DIR`.
3. Берет base branch из `origin/HEAD`, затем из `main`/`master`, затем из текущей ветки.
4. Создает ветку `fix/TICKET-123` для Bug/Defect/Incident и `feat/TICKET-123` для остальных типов задач.
5. Переводит задачу в Jira в `In Progress`.
6. Запускает Codex CLI.
7. Делает commit.
8. Пушит ветку в GitHub через `GITHUB_TOKEN`.
9. Создает draft PR через GitHub API.
10. Оставляет комментарий в Jira со ссылкой на PR.
11. Переводит задачу в `In Review`.

## Частые Ошибки

`Missing required environment variable: JIRA_BASE_URL`

Заполните локальный `.env`.

`GITHUB_REPO must use owner/repo format`

Укажите репозиторий в формате `owner/repo`, например `my-org/todo-app`.

`Project worktree is dirty`

В `PROJECT_DIR` есть незакоммиченные изменения. Закоммитьте или stash-ните их перед запуском.

`Cannot find Codex CLI executable`

Установите Codex CLI и проверьте авторизацию:

```bash
npm run codex:login:status
```

`No Jira transition to "In Progress" is available`

Для задачи недоступен такой переход из текущего статуса. Проверьте Jira workflow.
