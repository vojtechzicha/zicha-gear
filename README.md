# zicha-gear

A household electronics register: what each thing is, its paperwork and warranty, where it is, and what it is
plugged into. Wiring diagrams are generated from the recorded connections; an inventura mode walks one place at a
time. Next.js 16 + Payload 3 on MongoDB, Microsoft sign-in, files in OneDrive.

See [PRD.md](PRD.md) for the decisions and data model, [CLAUDE.md](CLAUDE.md) for development notes.

Single-user by design: only the addresses in `ALLOWED_EMAILS` can sign in. No inventory data is stored in this
repository.
