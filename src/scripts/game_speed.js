log_info("akhenaten: game_speed config started")

// Presets: 0% pause, 50% (0.5x), 100% (1x), 200% (2x), 300% (3x)
var GAME_SPEED_TICK_TIMER_FUDGE_MS = 2
var GAME_SPEED_MILLIS_PER_TICK = [0, 20, 35, 55, 80, 110, 160, 240, 350, 500, 700]

[es=event_update_game_tick_timer]
function event_update_game_tick_timer_handler(ev) {
    var speed = Math.round(game_features.gameopt_game_speed)
    if (speed <= 0) {
        game.tick_timer_ms = 700
        return
    }
    if (speed >= 300) {
        game.tick_timer_ms = 0
        return
    }
    if (speed >= 200) {
        game.tick_timer_ms = 12
        return
    }
    if (speed >= 100) {
        game.tick_timer_ms = 35
        return
    }
    var index = Math.floor((100 - speed) / 10)
    index = Math.clamp(index, 0, GAME_SPEED_MILLIS_PER_TICK.length - 1)
    game.tick_timer_ms = GAME_SPEED_MILLIS_PER_TICK[index] + GAME_SPEED_TICK_TIMER_FUDGE_MS
}