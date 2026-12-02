# PostgreSQL metadata inspector (experimental)

A separate TypeScript stdio MCP server for inspecting PostgreSQL schema metadata, including Supabase-hosted Postgres. It exposes only two operations: `list_tables` (visible base tables with RLS enabled/forced flags) and `describe_table` (visible column names, types and nullability). It does not read table rows, run arbitrary SQL, alter schemas, expose RLS policy contents or use Supabase service-role keys.

## Setup

Node.js 22, a trusted database, and a dedicated restricted login role with no row-read or write grants. Install and build:

```bash
cd postgres-tooling
npm install --ignore-scripts
npm test
npm run build
```

For a Supabase development project, use the direct Postgres connection or session pooler connection from the project's Connect panel, with the username/password of a dedicated restricted role (not the postgres owner). Configure the client with the connection string through its secret mechanism; do not commit it. Set `POSTGRES_METADATA_SCHEMAS` to a comma-separated allowlist of trusted application schemas. Supply the appropriate server CA file via `POSTGRES_METADATA_CA_FILE` if required. TLS certificate verification is enabled by default; URL query parameters are rejected to prevent overriding TLS configuration. For a local disposable database only, `POSTGRES_METADATA_LOCAL=1` permits plaintext loopback.

Example stdio client configuration (adapt the client format and supply the secret outside the committed file):

```json
{
  "mcpServers": {
    "postgres-metadata": {
      "command": "node",
      "args": ["/absolute/path/postgres-tooling/dist/server.js"],
      "env": {
        "POSTGRES_METADATA_SCHEMAS": "app",
        "POSTGRES_METADATA_CA_FILE": "/absolute/path/server-ca.pem"
      }
    }
  }
}
```

The process must also receive `POSTGRES_METADATA_URL` from the client environment. Never paste credentials into an agent prompt.

## Verification

The PR workflow provisions a disposable PostgreSQL 16 service and runs unit tests and an integration test over actual SQL plus stdio MCP transport. The fixture grants REFERENCES privileges for metadata visibility, with no SELECT permission; it includes a separate disallowed schema and an RLS-enabled table. The integration test verifies the role cannot select table rows. It does not use a live Supabase account or paid model calls.

## Untrusted metadata

Successful responses expose MCP `structuredContent` with declared output schemas and a validated JSON text fallback for compatible clients. Table and column names must match the supported lowercase identifier alphabet; unexpected fields, unsupported data types or unsafe identifiers fail the entire request without echoing the offending values. Names are never silently rewritten. This reduces the attack surface, but structured data and valid identifiers may still influence a model. Treat all tool output as untrusted data, scope agent tools and require authorisation for consequential downstream actions. The adversarial integration fixture checks response boundaries, not model-level prompt-injection resistance.

## Boundaries

Fixed parameterised catalog queries, explicit read-only transactions, allowlisted schemas, connection/query timeouts and bounded outputs. RLS flags alone do not establish whether policies are correct. Metadata can itself be sensitive: expose only deliberately authorised schemas. This prototype supports simple lowercase identifiers, not all PostgreSQL identifiers; output is capped at 100 rows and indicates truncation. It is not a full Supabase MCP replacement. Hosted Supabase connectivity, credential lifecycle and separate agent evaluation remain unverified. No results from the Flutter benchmark are attributed to this tool.

References: [Supabase database connections](https://supabase.com/docs/guides/database/connecting-to-postgres), [node-postgres parameterised queries](https://node-postgres.com/features/queries), [transactions](https://node-postgres.com/features/transactions), [TLS](https://node-postgres.com/features/ssl).
