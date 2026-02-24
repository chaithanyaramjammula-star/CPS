import { GameManager } from './modules/GameManager.js';
import { CpsTest } from './modules/CpsTest.js';
import { Gridshot } from './modules/Gridshot.js';
import { StrafeSync } from './modules/StrafeSync.js';
import { SpacebarStamina } from './modules/SpacebarStamina.js';
import { ReactionGod } from './modules/ReactionGod.js';
import { Lurch } from './modules/Lurch.js';

import { TypingTest } from './modules/TypingTest.js';

document.addEventListener('DOMContentLoaded', () => {
    const gameManager = new GameManager();

    console.log("Registering modules...");
    gameManager.registerModule('cps', new CpsTest());
    gameManager.registerModule('gridshot', new Gridshot());
    gameManager.registerModule('strafe', new StrafeSync());
    gameManager.registerModule('stamina', new SpacebarStamina());
    gameManager.registerModule('reaction', new ReactionGod());
    gameManager.registerModule('lurch', new Lurch());
    gameManager.registerModule('typing', new TypingTest());
    console.log("Modules registered.");
});
