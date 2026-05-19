type Props = {
  hasSnapshot: boolean;
  onTake: () => void;
  onClear: () => void;
  onRestore: () => void;
};

export default function SnapshotBar({ hasSnapshot, onTake, onClear, onRestore }: Props) {
  return (
    <div className="snapshot-bar">
      <button type="button" onClick={onTake}>
        {hasSnapshot ? '스냅샷 갱신' : '스냅샷 저장'}
      </button>
      <button type="button" onClick={onRestore} disabled={!hasSnapshot}>
        스냅샷으로 복원
      </button>
      <button type="button" onClick={onClear} disabled={!hasSnapshot}>
        스냅샷 해제
      </button>
    </div>
  );
}
