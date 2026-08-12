# VieChat Core AI Guidelines & Master Engineering Rules

These rules strictly apply to all AI models, agents, and subagents operating within the VieChat repository.

---

## 1. Senior Engineering Mindset & Pre-Coding Inspection
- **Inspect Before Coding**: Thoroughly read existing workspace files, folder structures, DTOs, components, and hooks before writing code.
- **Search First, Reuse Always**: NEVER re-implement helper functions, constants, types, DTOs, or components that already exist. Reuse, extend, or refactor existing code.
- **Dependency Audit**: Always inspect `package.json` in `backend/` or `frontend/` before adding any new npm package. Prefer existing dependencies or native capabilities.

---

## 2. Targeted Patch Mode & Git-Friendliness
- **Targeted Edits Only**: Make minimal, line-specific edits. NEVER rewrite an entire file when modifying minor logic.
- **Git-Friendly Formatting**: Maintain existing code formatting, line endings, and import ordering. Minimize git diff noise.

---

## 3. Backend Standards (NestJS Architecture)
When building backend features, implement a complete, robust NestJS feature module:
- **Module**: Proper import/export dependency wiring.
- **Controller**: Route handling, explicit HTTP status codes, decorator metadata. No business logic in controllers.
- **Service**: Encapsulated business logic and data access.
- **DTO**: Full runtime validation using `class-validator` and `class-transformer` for all payloads, query params, and path params.
- **API Consistency & Logging**:
  - Use NestJS built-in exception filters (`BadRequestException`, `NotFoundException`, etc.).
  - Use NestJS `Logger` (`private readonly logger = new Logger(ServiceName.name)`). Remove all `console.log`.

---

## 4. Prisma ORM & Database Safety Rules
- **Migration-First Approach**: Schema changes in `prisma/schema.prisma` MUST be accompanied by a Prisma migration (`npx prisma migrate dev --name <migration_name>`). NEVER suggest direct un-tracked schema updates or unsafe database pushes in production.
- **Backward Compatibility**: Ensure new columns have default values or are optional so existing queries do not fail.
- **N+1 Query Prevention & Optimization**:
  - **NEVER execute `await prisma...` inside a loop (`for`, `map`, `forEach`)**. Use `createMany`, `deleteMany`, or `findMany({ where: { id: { in: ids } } })` to batch operations in 1 SQL query.
  - **No Table Dumps for Single Lookup**: Never fetch entire table (`findMany()`) then array `.find()`. Query exact `id` via `findUnique` or targeted `where`.
  - **Select & Include Efficiency**: Use explicit `select` / `include` to fetch related entities in a single JOIN query, avoid over-fetching, and ensure database indexes on foreign keys.

---

## 5. Frontend Standards (Next.js App Router)
- **Modular Component Design**: Split pages into reusable components with strict TypeScript prop interfaces.
- **Validation**: Form validation matching backend DTO schemas (Zod / React Hook Form).
- **Explicit UI States**: Always implement Loading, Error, Empty, and Success states gracefully without layout shift.

---

## 6. TypeScript Strictness & Clean Code
- **Clean Architecture**: Follow SOLID, DRY, KISS, and YAGNI principles.
- **Strict Typing**: NO `any`, NO unjustified `unknown`, NO `@ts-ignore`. Explicit return types on all functions.

---

## 7. Mandatory Unit & Integration Testing
- **Backend Tests**: Unit tests (`*.spec.ts`) for every service method, controller endpoint, guard, and pipe using Jest with mocked dependencies (`PrismaService`).
- **Frontend Tests**: Unit tests (`*.test.tsx`) for components, custom hooks, and state handlers.
- **Coverage**: Cover success cases, validation failures, edge cases, and exception paths. No feature is complete without tests.

---

## 8. Definition of Done Checklist
- [ ] Read & inspected existing code (zero duplication)
- [ ] Targeted patch edits applied (minimal diffs)
- [ ] Complete NestJS structure (Module, Controller, Service, DTO, Logger)
- [ ] Next.js components clean with explicit UI states
- [ ] Prisma migration generated (`npx prisma migrate dev`)
- [ ] Strict TypeScript used (no `any`)
- [ ] Unit tests written & passing (`*.spec.ts` / `*.test.tsx`)
- [ ] Zero build/lint/type errors
