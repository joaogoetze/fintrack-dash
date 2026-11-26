import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { WorkspaceMember } from "../../../types/Auth";

import { authApi } from "../../../api/auth";
import { useAuthStore } from "../../../stores/authStore";
import { toastApiError } from "../../../utils/toast";
import SelectField from "../../ui/SelectField/SelectField";

interface MemberFieldProps {
  id: string;
  value: number | "";
  onChange: (value: number | "") => void;
  error?: string;
  defaultToCurrentUser: boolean;
}

function MemberField({ id, value, onChange, error, defaultToCurrentUser }: MemberFieldProps) {
  const userId = useAuthStore((state) => state.user?.id);
  const workspaceId = useAuthStore((state) => state.activeWorkspaceId);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const appliedDefault = useRef(false);
  const selectCurrentUser = useEffectEvent((data: WorkspaceMember[]) => {
    if (!defaultToCurrentUser || appliedDefault.current) return;
    const current = data.find((member) => member.userId === userId);
    if (!current) return;
    appliedDefault.current = true;
    onChange(current.id);
  });

  useEffect(() => {
    if (!workspaceId) return;
    let cancelled = false;

    authApi.getWorkspaceMembers(workspaceId)
      .then((data) => {
        if (cancelled) return;
        setMembers(data);
        selectCurrentUser(data);
      })
      .catch((err) => {
        if (!cancelled) toastApiError(err, "Erro ao carregar membros");
      });

    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  const showEmpty = !defaultToCurrentUser || value === "";

  return (
    <div className="form-field">
      <label htmlFor={id} className="required">Membro</label>
      <SelectField
        id={id}
        value={value}
        onChange={(event) => {
          const next = event.target.value === "" ? "" : Number(event.target.value);
          onChange(next);
        }}
        aria-required
      >
        {showEmpty && <option value="">Selecione um membro</option>}
        {members.map((member) => (
          <option key={member.id} value={member.id}>
            {member.name}
          </option>
        ))}
      </SelectField>
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export default MemberField;
