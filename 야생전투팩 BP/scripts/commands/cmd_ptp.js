import { world, system } from "@minecraft/server";
import { ActionFormData, FormCancelationReason } from "@minecraft/server-ui";
import { Game, TEAM_DATA, PlayerStateData } from "../game/data";
import { transNametoPlayer } from "../utils/support-functions";

export function PTPHandle(origin) {
    const player = origin.sourceEntity;
    if (!player || player.typeId !== 'minecraft:player') return undefined;

    if (Game.state != "play") {
        return {
            message: `command.failure.NotGameStart.tpUI`,
            status: 1
        }
    }

    if (PlayerStateData[player.name]) {
        return {
            message: `command.failure.playerUseTpUI`,
            status: 1
        }
    }

    const online = new Set(world.getAllPlayers().map(p => p.name));
    const storage = [];

    const form = new ActionFormData().title({ rawtext: [{ translate: `lateGameSpectator.tpUItitle` }] })

    for (let i = 0; i < Game.setting.teamCount; i++) {
        const { list: teamList, name: teamName, color: teamColor } = TEAM_DATA[i];

        for (const name of teamList) {
            if (!online.has(name)) continue;
            form.button(`[ §l${teamColor}${teamName}§r ] ${name}`)
            storage.push(name)
        }
    }

    if (storage.length === 0) {
        return {
            message: `command.failure.PTPnotPlayer`,
            status: 1
        }
    }

    system.run(async () => {
        // 채팅창이 열려 있으면 UserBusy로 취소되므로, 닫힐 때까지 재시도
        let res;
        do {
            if (!player.isValid) return;
            res = await form.show(player);
        } while (res.canceled && res.cancelationReason === FormCancelationReason.UserBusy);

        if (res.canceled || res.selection === undefined) return;

        const tpPlayer = transNametoPlayer(storage[res.selection]);
        if (!tpPlayer) {
            player.sendMessage({ rawtext: [{ translate: `command.failure.PTPnotPlayer` }] });
            return;
        }

        player.teleport(tpPlayer.location, { dimension: tpPlayer.dimension });
    })
}
