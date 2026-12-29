log_info("akhenaten: sidebar extra started")

var SIDEBAR_EXTRA_DISPLAY_NONE = 0
var SIDEBAR_EXTRA_DISPLAY_GAME_SPEED = 1
var SIDEBAR_EXTRA_DISPLAY_UNEMPLOYMENT = 2
var SIDEBAR_EXTRA_DISPLAY_RATINGS = 4
var SIDEBAR_EXTRA_DISPLAY_ALL = 7

var EXTRA_INFO_HEIGHT_GAME_SPEED = 0
var EXTRA_INFO_HEIGHT_UNEMPLOYMENT = 38
var EXTRA_INFO_HEIGHT_RATINGS = 190
var EXTRA_INFO_HEIGHT_NILOMETER = 36
var SIDEBAR_EXTRA_START_Y = 480

var sidebar_extra_nilometer_cache = { state: -1, quality: -1, progress: -1 }

function sidebar_draw_hbar(winX, winY, x, y, w, h, value, maxVal, fillColor) {
    var ratio = (maxVal > 0) ? (value / maxVal) : (value > 0 ? 1 : 0)
    if (ratio < 0) ratio = 0
    if (ratio > 1) ratio = 1
    var fillW = Math.round((w - 2) * ratio)
    ui.begin_widget({ x: winX + x, y: winY + y })
    // Carved dark stone track with subtle gold/bronze frame
    ui.fill_rect({ x: 0, y: 0 }, { x: w, y: h }, 0xff22170e)
    ui.fill_rect({ x: 0, y: 0 }, { x: w, y: 1 }, 0xff140d07)
    ui.fill_rect({ x: 0, y: h - 1 }, { x: w, y: 1 }, 0xff8c6d42)
    ui.fill_rect({ x: 0, y: 0 }, { x: 1, y: h }, 0xff140d07)
    ui.fill_rect({ x: w - 1, y: 0 }, { x: 1, y: h }, 0xff8c6d42)
    if (fillW > 0) {
        ui.fill_rect({ x: 1, y: 1 }, { x: fillW, y: h - 2 }, fillColor)
    }
    ui.end_widget()
}

function sidebar_extra_objective_row(headerEl, currentEl, headerGroup, headerId, current, targetRaw) {
    var t = targetRaw
    if (scenario.is_open_play) {
        t = 0
    }
    headerEl.text = __loc(headerGroup, headerId)
    var met = (t <= 0) || (current >= t)
    currentEl.font = met ? FONT_NORMAL_BLACK_ON_DARK : FONT_NORMAL_YELLOW
    currentEl.text = current + " (" + t + ")"
}

function sidebar_extra_calculate_displayable_info(isCollapsed, sidebarInfoOn, infoRequested, availableHeight) {
    if (isCollapsed || !sidebarInfoOn || infoRequested === SIDEBAR_EXTRA_DISPLAY_NONE) {
        return SIDEBAR_EXTRA_DISPLAY_NONE
    }
    var result = SIDEBAR_EXTRA_DISPLAY_NONE
    var ah = availableHeight
    if (ah >= EXTRA_INFO_HEIGHT_UNEMPLOYMENT && (infoRequested & SIDEBAR_EXTRA_DISPLAY_UNEMPLOYMENT)) {
        ah -= EXTRA_INFO_HEIGHT_UNEMPLOYMENT
        result |= SIDEBAR_EXTRA_DISPLAY_UNEMPLOYMENT
    }
    if (ah >= EXTRA_INFO_HEIGHT_RATINGS && (infoRequested & SIDEBAR_EXTRA_DISPLAY_RATINGS)) {
        result |= SIDEBAR_EXTRA_DISPLAY_RATINGS
    }
    return result
}

function sidebar_extra_set_pos(el, x, y) {
    if (!el) return
    el.pos = { x: x, y: y }
}

function sidebar_extra_apply_nilometer_offsets(window, niloOn) {
    var dy = niloOn ? EXTRA_INFO_HEIGHT_NILOMETER : 0
    var base = SIDEBAR_EXTRA_START_Y

    sidebar_extra_set_pos(window.nilometer_quality, 11, base + 5)
    sidebar_extra_set_pos(window.nilometer_phase, 11, base + 21)

    // Speed controls moved to top bar
    sidebar_extra_set_pos(window.speed_header, -200, -200)
    sidebar_extra_set_pos(window.speed_current, -200, -200)
    sidebar_extra_set_pos(window.dec_speed, -200, -200)
    sidebar_extra_set_pos(window.inc_speed, -200, -200)

    // Stats with clean horizontal bar rows
    var sy = base + 6 + dy
    sidebar_extra_set_pos(window.unemp_header, 11, sy)
    sidebar_extra_set_pos(window.unemp_current, 98, sy)

    sidebar_extra_set_pos(window.population_header, 11, sy + 36)
    sidebar_extra_set_pos(window.population_current, 86, sy + 36)

    sidebar_extra_set_pos(window.culture_header, 11, sy + 72)
    sidebar_extra_set_pos(window.culture_current, 86, sy + 72)

    sidebar_extra_set_pos(window.prosperity_header, 11, sy + 108)
    sidebar_extra_set_pos(window.prosperity_current, 86, sy + 108)

    sidebar_extra_set_pos(window.monument_header, 11, sy + 144)
    sidebar_extra_set_pos(window.monument_current, 86, sy + 144)

    sidebar_extra_set_pos(window.kingdom_header, 11, sy + 180)
    sidebar_extra_set_pos(window.kingdom_current, 86, sy + 180)
}

function sidebar_extra_apply_visibility(window, mask, niloOn) {
    var showUnemp = (mask & SIDEBAR_EXTRA_DISPLAY_UNEMPLOYMENT) !== 0
    var showRatings = (mask & SIDEBAR_EXTRA_DISPLAY_RATINGS) !== 0

    if (window.nilometer_quality) window.nilometer_quality.enabled = niloOn
    if (window.nilometer_phase) window.nilometer_phase.enabled = niloOn

    window.dec_speed.enabled = false
    window.inc_speed.enabled = false
    window.speed_header.enabled = false
    window.speed_current.enabled = false

    window.unemp_header.enabled = showUnemp
    window.unemp_current.enabled = showUnemp

    window.population_header.enabled = showRatings
    window.population_current.enabled = showRatings
    window.culture_header.enabled = showRatings
    window.culture_current.enabled = showRatings
    window.prosperity_header.enabled = showRatings
    window.prosperity_current.enabled = showRatings
    window.monument_header.enabled = showRatings
    window.monument_current.enabled = showRatings
    window.kingdom_header.enabled = showRatings
    window.kingdom_current.enabled = showRatings

    window.extra_background.enabled = niloOn || mask !== SIDEBAR_EXTRA_DISPLAY_NONE
}

function sidebar_extra_embed_height_px(collapsed, mask, niloOn) {
    if (collapsed) return 0
    var h = niloOn ? EXTRA_INFO_HEIGHT_NILOMETER : 0
    if (mask === SIDEBAR_EXTRA_DISPLAY_NONE && !niloOn) return 0
    if (mask & SIDEBAR_EXTRA_DISPLAY_UNEMPLOYMENT) h += EXTRA_INFO_HEIGHT_UNEMPLOYMENT
    if (mask & SIDEBAR_EXTRA_DISPLAY_RATINGS) h += EXTRA_INFO_HEIGHT_RATINGS
    return h
}

function sidebar_extra_update_nilometer(window, niloOn) {
    if (!niloOn || !window.nilometer_quality || !window.nilometer_phase) {
        sidebar_extra_nilometer_cache.state = -1
        sidebar_extra_nilometer_cache.quality = -1
        sidebar_extra_nilometer_cache.progress = -1
        return
    }
    var state = city.floods.state
    var quality = city.floods.expected_quality()
    var progress = city.floods.flood_progress
    var cache = sidebar_extra_nilometer_cache
    if (cache.state === state && cache.quality === quality && cache.progress === progress) return
    cache.state = state
    cache.quality = quality
    cache.progress = progress
    window.nilometer_quality.text = floods_ui_format_next_line(quality)
    window.nilometer_phase.text = floods_ui_format_phase(state)
    if (floods_ui_show_water_bar(state)) {
        window.nilometer_phase.text += " (" + floods_ui_water_level(progress) + "/30)"
    }
}

[es=(sidebar_window_expanded, ui_draw_extra)]
function sidebar_window_extra_ui_draw_foreground(window) {
    var sidebarOn = !!game_features.gameui_sidebar_info
    var collapsed = false
    var niloOn = floods_ui_enhanced_active()

    var ladderBudget = screen.height - window.pos.y - SIDEBAR_EXTRA_START_Y - 56
    if (ladderBudget < 0) ladderBudget = 0
    if (niloOn) {
        ladderBudget -= EXTRA_INFO_HEIGHT_NILOMETER
        if (ladderBudget < 0) ladderBudget = 0
    }
    var mask = sidebar_extra_calculate_displayable_info(collapsed, sidebarOn, SIDEBAR_EXTRA_DISPLAY_ALL, ladderBudget)

    sidebar_extra_apply_nilometer_offsets(window, niloOn)
    sidebar_extra_apply_visibility(window, mask, niloOn)

    var embedPx = sidebar_extra_embed_height_px(collapsed, mask, niloOn)
    var blocksY = embedPx > 0 ? ((embedPx + 15) >> 4) : 0
    window.extra_background.size = { x: px(10), y: px(blocksY) }

    // Dedicated bottom-right dock for Bug Report + AI Governor icons
    var dockH = 48
    var dockY = screen.height - window.pos.y - dockH - 2
    if (dockY < SIDEBAR_EXTRA_START_Y + embedPx + 4) {
        dockY = SIDEBAR_EXTRA_START_Y + embedPx + 4
    }
    ui.begin_widget({ x: window.pos.x + 68, y: window.pos.y + dockY })
    ui.fill_rect({ x: 0, y: 0 }, { x: 92, y: 46 }, 0xff2f2214)
    ui.fill_rect({ x: 0, y: 0 }, { x: 92, y: 1 }, 0xffb89460)
    ui.fill_rect({ x: 0, y: 45 }, { x: 92, y: 1 }, 0xff160f08)
    ui.fill_rect({ x: 0, y: 0 }, { x: 1, y: 46 }, 0xffb89460)
    ui.fill_rect({ x: 91, y: 0 }, { x: 1, y: 46 }, 0xff160f08)
    ui.end_widget()

    sidebar_extra_set_pos(window.report_bug, 74, dockY + 4)
    sidebar_extra_set_pos(window.ai_governor, 116, dockY + 4)

    sidebar_extra_update_nilometer(window, niloOn)

    window.unemp_current.text = city.labor.unemployment_percentage + "%"

    sidebar_extra_objective_row(window.population_header, window.population_current, 53, 6, city.population, city.winning.population.goal)
    sidebar_extra_objective_row(window.culture_header, window.culture_current, 53, 1, city.rating.culture, city.winning.culture.goal)
    sidebar_extra_objective_row(window.prosperity_header, window.prosperity_current, 53, 2, city.rating.prosperity, city.winning.prosperity.goal)
    sidebar_extra_objective_row(window.monument_header, window.monument_current, 53, 3, city.rating.monument, city.winning.monuments.goal)
    sidebar_extra_objective_row(window.kingdom_header, window.kingdom_current, 53, 4, city.rating.kingdom, city.winning.kingdom.goal)

    // Draw horizontal progress bars right under each stat row
    var dy = niloOn ? EXTRA_INFO_HEIGHT_NILOMETER : 0
    var sy = SIDEBAR_EXTRA_START_Y + 6 + dy
    var barW = 138
    var barH = 11
    if (mask & SIDEBAR_EXTRA_DISPLAY_UNEMPLOYMENT) {
        var uPct = city.labor.unemployment_percentage
        var uCol = (uPct > 20) ? 0xffc83828 : ((uPct > 10) ? 0xffd89c28 : 0xff3ea848)
        sidebar_draw_hbar(window.pos.x, window.pos.y, 11, sy + 18, barW, barH, uPct, 100, uCol)
    }
    if (mask & SIDEBAR_EXTRA_DISPLAY_RATINGS) {
        var pGoal = scenario.is_open_play ? 1000 : Math.max(city.winning.population.goal, 1)
        var cGoal = scenario.is_open_play ? 100 : Math.max(city.winning.culture.goal, 1)
        var prGoal = scenario.is_open_play ? 100 : Math.max(city.winning.prosperity.goal, 1)
        var mGoal = scenario.is_open_play ? 100 : Math.max(city.winning.monuments.goal, 1)
        var kGoal = scenario.is_open_play ? 100 : Math.max(city.winning.kingdom.goal, 1)

        sidebar_draw_hbar(window.pos.x, window.pos.y, 11, sy + 54,  barW, barH, city.population,        pGoal,  0xffd84828)
        sidebar_draw_hbar(window.pos.x, window.pos.y, 11, sy + 90,  barW, barH, city.rating.culture,    cGoal,  0xffd8a028)
        sidebar_draw_hbar(window.pos.x, window.pos.y, 11, sy + 126, barW, barH, city.rating.prosperity, prGoal, 0xff3ea848)
        sidebar_draw_hbar(window.pos.x, window.pos.y, 11, sy + 162, barW, barH, city.rating.monument,   mGoal,  0xff4a8ed8)
        sidebar_draw_hbar(window.pos.x, window.pos.y, 11, sy + 198, barW, barH, city.rating.kingdom,    kGoal,  0xffc86030)
    }
}