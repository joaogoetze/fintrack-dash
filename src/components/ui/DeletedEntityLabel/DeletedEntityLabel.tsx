import { deletedEntityLabel } from "../../../utils/deletedEntityLabel";

interface DeletedEntityLabelProps {
  name?: string | null;
  deleted?: boolean | null;
  empty?: string;
}

function DeletedEntityLabel({ name, deleted, empty = "-" }: DeletedEntityLabelProps) {
  const label = deletedEntityLabel(name, deleted);
  if (!label) return <>{empty}</>;
  return <span className={deleted ? "entity-deleted" : undefined} title={label}>{label}</span>;
}

export default DeletedEntityLabel;
