# Unity Claude Skills

Bộ skills cá nhân cho **Claude Code** chuyên dùng làm game Unity.

Mục tiêu: có một bộ skill nhỏ, rõ ràng, dễ bảo trì — tập trung vào **game feel**, **architecture Unity** và **engineering discipline**. Không dùng full agent studio nặng.

## Nguồn gốc

- Nền tảng chính: [devdavv/unity-ai-workflow](https://github.com/devdavv/unity-ai-workflow)
- Engineering skills (cherry-pick): [mattpocock/skills](https://github.com/mattpocock/skills)
- Cấu trúc & best practice: [shanraisshan/claude-code-best-practice](https://github.com/shanraisshan/claude-code-best-practice)

## Cấu trúc repo

```
.
├── CLAUDE.md
├── .claude/
│   ├── skills/          # Skills chính
│   ├── commands/        # Slash commands
│   ├── agents/          # (optional) Subagents
│   ├── rules/           # Path-scoped rules
│   └── settings.json
├── docs/                # Project docs templates
├── templates/           # GDD, GFD, SessionState...
└── README.md
```

## Skills chính

### Từ mattpocock (đã chỉnh nhẹ nếu cần)
- `/grill-me` + `grilling` — phỏng vấn kỹ trước khi làm
- `/grill-with-docs` — grill + ghi glossary/ADR
- `/tdd` — red-green vertical slice
- `/code-review` — review 2 trục (standards + spec)
- `/diagnosing-bugs`
- `/handoff` — chuyển session

### Từ unity-ai-workflow
- `/uw-cmd-implement-feature` (quan trọng nhất)
- `/uw-cmd-brainstorm`
- `/uw-cmd-polish`
- `/uw-cmd-review`
- Các skill hỗ trợ game feel, ScriptableObject, verification

### Custom (nên tự viết thêm)
- `grill-feature` — phiên bản grill chuyên Unity
- `unity-architecture`
- `game-feel`

## Cách sử dụng

### Cách 1: Copy vào project Unity (khuyến nghị cho bắt đầu)

```bash
# Trong project Unity của bạn
cp -r /path/to/this-repo/.claude .claude
cp /path/to/this-repo/CLAUDE.md .
```

Sau đó mở Claude Code trong thư mục project.

### Cách 2: Dùng như plugin

```bash
claude --plugin-dir /path/to/this-repo
```

### Flow làm việc đề xuất

```
Ý tưởng mới
  → /grill-me hoặc /grill-feature
  → /uw-cmd-implement-feature (hoặc /tdd)
  → /code-review
  → /handoff (khi cần chuyển session)
```

## Nguyên tắc

- Giữ `CLAUDE.md` dưới 100–150 dòng
- Ưu tiên **user-invoked** skill hơn model-invoked
- Skill nhỏ, composable, dễ sửa
- Game feel phải được nghĩ đến trước khi viết code gameplay
- Review định kỳ và xóa skill không dùng

## Cập nhật

Khi muốn cập nhật skill từ nguồn gốc:

```bash
# Ví dụ cập nhật một skill từ mattpocock
cd /tmp
git clone --depth 1 https://github.com/mattpocock/skills.git
# copy lại skill cần thiết vào .claude/skills/
```

## License

MIT (các skill lấy từ nguồn gốc giữ nguyên license của họ)
