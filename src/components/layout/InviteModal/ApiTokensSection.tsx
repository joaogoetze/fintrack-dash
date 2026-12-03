import { Copy, KeyRound, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import type { ApiTokenListItem } from "../../../types/ApiToken";

import { createApiToken, listApiTokens, revokeApiToken } from "../../../api/apiTokens";
import { getApiBase } from "../../../utils/environment";
import ConfirmDialog from "../../ui/ConfirmDialog/ConfirmDialog";

function formatWhen(value?: Date | null): string {
  if (!value) return "nunca";
  return value.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface ApiTokensSectionProps {
  workspaceId: number;
}

export function ApiTokensSection({ workspaceId }: ApiTokensSectionProps) {
  const [tokens, setTokens] = useState<ApiTokenListItem[]>([]);
  const [name, setName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [tokenToRevoke, setTokenToRevoke] = useState<ApiTokenListItem | null>(null);
  const [listedWorkspaceId, setListedWorkspaceId] = useState(workspaceId);
  const mcpUrl = `${getApiBase()}/mcp`;

  if (workspaceId !== listedWorkspaceId) {
    setListedWorkspaceId(workspaceId);
    setCreatedToken(null);
    setName("");
    setTokenToRevoke(null);
  }

  useEffect(() => {
    if (!workspaceId) {
      return;
    }

    let cancelled = false;
    listApiTokens(workspaceId)
      .then((data) => {
        if (!cancelled) {
          setTokens(data);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Erro ao carregar tokens");
          setTokens([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Informe um nome para o token (ex: Cursor)");
      return;
    }
    try {
      setIsSubmitting(true);
      const created = await createApiToken(workspaceId, name.trim());
      setCreatedToken(created.token);
      setName("");
      const data = await listApiTokens(workspaceId);
      setTokens(data);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erro ao gerar token");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Copiado");
    } catch {
      toast.error("Não foi possível copiar");
    }
  };

  const handleRevoke = async () => {
    if (!tokenToRevoke) return;
    try {
      await revokeApiToken(workspaceId, tokenToRevoke.id);
      toast.success("Token revogado");
      setTokenToRevoke(null);
      setCreatedToken(null);
      const data = await listApiTokens(workspaceId);
      setTokens(data);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Erro ao revogar token");
    }
  };

  return (
    <div className="api-tokens-section">
      <div className="members-header">
        <span>Token de API</span>
        <KeyRound size={16} />
      </div>
      <p className="api-tokens-hint">
        Tokens pessoais deste espaço. O valor aparece só na criação. URL do MCP:{" "}
        <button type="button" className="api-tokens-url" onClick={() => handleCopy(mcpUrl)}>
          {mcpUrl}
        </button>
      </p>

      {createdToken && (
        <div className="api-token-secret">
          <p>Copie agora. Você não verá este token de novo.</p>
          <code>{createdToken}</code>
          <button type="button" className="btn-primary" onClick={() => handleCopy(createdToken)}>
            <Copy size={14} /> Copiar
          </button>
        </div>
      )}

      <form onSubmit={handleCreate} className="invite-inline">
        <input
          type="text"
          placeholder="Nome (ex: Cursor)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="modal-input"
          maxLength={60}
        />
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? "Gerando..." : "Gerar token"}
        </button>
      </form>

      {isLoading ? (
        <p className="api-tokens-empty">Carregando...</p>
      ) : tokens.length === 0 ? (
        <p className="api-tokens-empty">Nenhum token neste espaço.</p>
      ) : (
        <ul className="members-list">
          {tokens.map((token) => (
            <li key={token.id} className="member-row">
              <div className="member-info">
                <strong>{token.name}</strong>
                <span>
                  {token.tokenPrefix}… · criado {formatWhen(token.createdAt)} · usado{" "}
                  {formatWhen(token.lastUsedAt)}
                </span>
              </div>
              <button
                type="button"
                className="remove-member-btn"
                onClick={() => setTokenToRevoke(token)}
                title="Revogar"
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        isOpen={!!tokenToRevoke}
        title="Revogar token"
        message={
          tokenToRevoke
            ? `Revogar o token “${tokenToRevoke.name}” (${tokenToRevoke.tokenPrefix}…)? Agentes com esse token param de acessar este espaço.`
            : ""
        }
        confirmText="Revogar"
        onConfirm={handleRevoke}
        onClose={() => setTokenToRevoke(null)}
      />
    </div>
  );
}
