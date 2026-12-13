## Bug reports

George files bugs from his phone into the `app_bugs` table in the Supabase project `georgeke-general`. When asked to fix bugs, read that table's comment for how to list them, view the screenshots and mark them fixed. This app is `omokage`; also check open rows where `app` is null, since new reports aren't sorted yet.

## Charter (intent)

Read `CHARTER.md` before changing this app. It is the owner's ratified intent (why, taste, decisions), generated from the Charter app: the Global section applies to every app and the `omokage` section applies here. Do not edit it by hand. If a change would go against a line, say so and ask instead of working around it. Never copy numbers or personal details into it.

With read access to the Supabase project `georgeke-general`, the live version is:

`select scope, kind, title, text, because from charter_entries where status = 'active' and scope in ('global', 'omokage') order by scope, kind;`
