// relic hook (League 6 relic 47 Minion, root repo docs/design/relics-league6.md rows 45-48): while the player's minion is out, what their
// kill drops goes to the bank instead of the floor. Only obj_add from a dead npc's script with the receiver active comes here, so
// items players drop, other players' drops and ground spawns are never touched.
import InvType from '#/cache/config/InvType.js';
import ObjType from '#/cache/config/ObjType.js';
import VarPlayerType from '#/cache/config/VarPlayerType.js';
import { CoordGrid } from '#/engine/CoordGrid.js';
import { EntityLifeCycle } from '#/engine/entity/EntityLifeCycle.js';
import { NpcStat } from '#/engine/entity/NpcStat.js';
import Obj from '#/engine/entity/Obj.js';
import { ActiveNpc, ActiveObj } from '#/engine/script/ScriptPointer.js';
import ScriptState from '#/engine/script/ScriptState.js';

/** True when the whole drop went to the bank. What the bank cannot take is left for obj_add to put on the floor. */
export function relicMinionLoot(state: ScriptState, position: CoordGrid, objType: ObjType, count: number): boolean {
    if (!state.pointerGet(ActiveNpc[0])) {
        return false;
    }
    const npc = state.activeNpc;
    if (npc.isActive && npc.levels[NpcStat.HITPOINTS] > 0) {
        return false;
    }
    const player = state.activePlayer;
    const varp = VarPlayerType.getId('relic_c6'); // the serial of the minion that is out, 0 = none
    if (varp === -1 || !player.getVar(varp)) {
        return false;
    }

    const bank = InvType.getId('bank');
    const id = objType.certtemplate !== -1 && objType.certlink !== -1 ? objType.certlink : objType.id;
    // all or nothing, so a drop is never split between the bank and the floor
    const inv = player.getInventory(bank)!;
    const held = inv.getItemCount(id);
    if (held === 0 ? inv.freeSlotCount < 1 : held + count > 0x7fffffff) {
        return false;
    }
    player.invAdd(bank, id, count);

    // the script may go on to use the obj it added: give it one that is not in the world
    state.activeObj = new Obj(position.level, position.x, position.z, EntityLifeCycle.DESPAWN, objType.id, objType.stackable ? count : 1);
    state.pointerAdd(ActiveObj[state.intOperand]);
    return true;
}
