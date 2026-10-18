import { useArena } from '../../arena/ArenaContext';
import QuestLog from '../../arena/world/QuestLog';
import { ListView, StarterPicker } from './ArenaHub';

// The same fights, quests and map progress as the World tab, without walking.
// Useful with a screen reader or on a slow device.
export default function ArenaList() {
  const { save } = useArena();
  if (save.pets.length === 0) return <StarterPicker />;
  return (
    <div className="space-y-8">
      <ListView />
      <div id="quest-log" className="scroll-mt-4 outline-none">
        <QuestLog />
      </div>
    </div>
  );
}
