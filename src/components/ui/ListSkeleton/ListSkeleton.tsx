import "./ListSkeleton.css";

function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="list-skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="list-skeleton-row" />
      ))}
    </div>
  );
}

export default ListSkeleton;
