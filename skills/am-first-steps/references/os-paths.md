# Click paths and labels

Use the person's language for menu names; keep app names (Claude, Code, Local, Open folder…) as they appear on
screen, which is usually English.

## Development folder in the home folder

| Language | Mac (Finder) | Windows (File Explorer) | Suggested folder name |
| --- | --- | --- | --- |
| English | Finder → **Go → Home** → **File → New Folder** | File Explorer → type `%USERPROFILE%` in the address bar → Enter → **New → Folder** | `Development` |
| Spanish | Finder → **Ir → Inicio** → **Archivo → Nueva carpeta** | Explorador de archivos → `%USERPROFILE%` → Intro → **Nuevo → Carpeta** | `Development` or `Desarrollo` |
| German | Finder → **Gehe zu → Benutzerordner** → **Ablage → Neuer Ordner** | Datei-Explorer → `%USERPROFILE%` → Enter → **Neu → Ordner** | `Development` or `Entwicklung` |
| French | Finder → **Aller → Départ** → **Fichier → Nouveau dossier** | Explorateur de fichiers → `%USERPROFILE%` → Entrée → **Nouveau → Dossier** | `Development` or `Developpement` |
| Japanese | Finder → **移動 → ホーム** → **ファイル → 新規フォルダ** | エクスプローラー → `%USERPROFILE%` → Enter → **新規作成 → フォルダー** | `Development` |
| Chinese | 访达 → **前往 → 个人** → **文件 → 新建文件夹** | 文件资源管理器 → `%USERPROFILE%` → 回车 → **新建 → 文件夹** | `Development` |

Folder names: no spaces, no accents or non-ASCII characters. Never inside iCloud, OneDrive, Dropbox, Google Drive
or a synced Desktop/Documents folder (sync tools fight with Git; GitHub is the backup). One folder per project
inside it, lowercase with hyphens: the name becomes the GitHub repo and the web address
(`my-first-app.vercel.app`).

You can create folders yourself (`mkdir -p ~/Development/<name>` on Mac/Linux;
`New-Item -ItemType Directory "$HOME\Development\<name>"` in PowerShell). Show them where it is afterwards.

## Opening a project in the coding agent

- Claude desktop app: **Code** tab → under the message box **Local** → **Open folder…** → the project → trust it
  if asked. Permission mode **Manual** (asks before changing files or running commands).
- Codex app: open the folder from the app's project picker.
- Other tools: their "Open folder" / workspace action.

The conversation history stays in the app after closing and reopening it.

## Terminal

Most of the time you run commands for them. If they need one:

- Inside the coding agent: Claude has a built-in terminal (`` Ctrl + ` ``).
- Mac: **Terminal** (Cmd + Space → type "Terminal" → Enter).
- Windows: **PowerShell** (Start → type "PowerShell" → Enter). Not "Command Prompt", not "Windows PowerShell ISE".

Explain once: "A terminal is a window where you type commands instead of clicking. I'll do most of it."

## Opening a file in an editor (keys, only if the key window can't open)

VS Code (https://code.visualstudio.com, optional but recommended): **File → Open Folder…** → the project →
click the file in the left sidebar. TextEdit (Mac) or Notepad (Windows) also work for `.env.local`; on Mac,
hidden files appear in Finder with Cmd + Shift + . (period).
