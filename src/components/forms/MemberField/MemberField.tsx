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
  defaultMemberId?: number | "";
  onReady?: (ready: boolean) => void;
}

function MemberField({ id, value, onChange, error, defaultToCurrentUser, defaultMemberId, onReady }: MemberFieldProps) {
  const userId = useAuthStore((state) => state.user?.id);
  const workspaceId = useAuthStore((state) => state.activeWorkspaceId);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [ready, setReady] = useState(false);
  const appliedDefault = useRef(false);
  const selectCurrentUser = useEffectEvent((data: WorkspaceMember[]) => {
    if (!defaultToCurrentUser || appliedDefault.current) return;
    if (defaultMemberId !== undefined && defaultMemberId !== "") {
      appliedDefault.current = true;
      onChange(defaultMemberId);
      return;
    }
    const current = data.find((member) => member.userId === userId);
    if (!current) return;
    appliedDefault.current = true;
    onChange(current.id);
  });
  const notifyReady = useEffectEvent((next: boolean) => {
    onReady?.(next);
  });

  useEffect(() => {
    if (!workspaceId) return;
    let cancelled = false;

    authApi.getWorkspaceMembers(workspaceId)
      .then((data) => {
        if (cancelled) return;
        setMembers(data);
        selectCurrentUser(data);
        setReady(true);
        notifyReady(true);
      })
      .catch((err) => {
        if (cancelled) return;
        setReady(false);
        notifyReady(false);
        toastApiError(err, "Erro ao carregar membros");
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
        disabled={!ready}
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
