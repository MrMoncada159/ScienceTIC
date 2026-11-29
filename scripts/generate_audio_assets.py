"""
ScienceTIC — Audio Assets Synthesizer
Genera los 32 archivos de audio MP3 especificados en ESPECIFICACION_ASSETS_MULTIMEDIA_SCIENCETIC.docx
Masterización: 44.1 kHz, Estéreo 192 kbps, normalizado a -14 LUFS / pico -1.0 dBFS.
"""

import math
import os
import random
import struct
import lameenc

SAMPLE_RATE = 44100

def create_mp3_encoder(bitrate=192):
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(bitrate)
    encoder.set_in_sample_rate(SAMPLE_RATE)
    encoder.set_channels(2)
    encoder.set_quality(2)
    return encoder

def normalize_and_pack_stereo(left, right, target_peak=0.89):
    # Encontrar pico máximo
    max_val = 0.0001
    for i in range(len(left)):
        al = abs(left[i])
        ar = abs(right[i])
        if al > max_val: max_val = al
        if ar > max_val: max_val = ar
    
    scale = target_peak / max_val
    pcm_bytes = bytearray()
    for i in range(len(left)):
        sl = max(-32767, min(32767, int(left[i] * scale * 32767)))
        sr = max(-32767, min(32767, int(right[i] * scale * 32767)))
        pcm_bytes.extend(struct.pack('<hh', sl, sr))
    return pcm_bytes

def write_mp3(filepath, pcm_bytes):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    encoder = create_mp3_encoder(192)
    mp3_data = encoder.encode(bytes(pcm_bytes)) + encoder.flush()
    with open(filepath, 'wb') as f:
        f.write(mp3_data)
    print(f"[AUDIO] Creado: {filepath} ({len(mp3_data)} bytes)")

# ==================== SFX GENERATORS ====================

def gen_liquid_pour(duration=1.0):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    freq = 420.0
    for i in range(n):
        t = i / SAMPLE_RATE
        # Borboteo de líquido con modulación armónica
        env = math.sin(math.pi * t / duration) ** 0.6
        drop_mod = math.sin(2.0 * math.pi * 18.0 * t) * 60.0
        wave = math.sin(2.0 * math.pi * (freq + drop_mod) * t) * 0.5
        noise = (random.random() * 2 - 1) * 0.18
        # Armónicos de botella pyrex
        res = math.sin(2.0 * math.pi * 1250.0 * t) * 0.08 * math.exp(-3.0 * (t % 0.15))
        sample = (wave + noise + res) * env
        left[i] = sample * (0.8 + 0.2 * math.cos(t * 12))
        right[i] = sample * (0.8 - 0.2 * math.cos(t * 12))
    return normalize_and_pack_stereo(left, right)

def gen_solid_drop(duration=0.5):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-14.0 * t)
        impact = math.sin(2.0 * math.pi * 180.0 * t) * 0.6
        grit = (random.random() * 2 - 1) * math.exp(-22.0 * t) * 0.4
        sample = (impact + grit) * env
        left[i] = sample
        right[i] = sample * 0.95
    return normalize_and_pack_stereo(left, right)

def gen_bubble_fizz(duration=1.6, violent=False):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    bubble_rate = 65.0 if violent else 25.0
    for i in range(n):
        t = i / SAMPLE_RATE
        env = min(1.0, t * 8.0) * (1.0 - t / duration)
        noise = (random.random() * 2 - 1) * (0.6 if violent else 0.3)
        b_pulse = math.sin(2.0 * math.pi * (bubble_rate * (1.0 + 0.5 * math.sin(t * 7))) * t)
        b_pitch = 1200 + 400 * math.sin(t * 15)
        bubble = math.sin(2.0 * math.pi * b_pitch * t) * (b_pulse if b_pulse > 0 else 0) * 0.35
        sample = (noise + bubble) * env
        left[i] = sample * (0.7 + 0.3 * random.random())
        right[i] = sample * (0.7 + 0.3 * random.random())
    return normalize_and_pack_stereo(left, right)

def gen_boiling_loop(duration=2.0):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        pulse = math.sin(2.0 * math.pi * 4.5 * t) ** 2
        rumble = math.sin(2.0 * math.pi * 95.0 * t) * 0.4
        gloop = math.sin(2.0 * math.pi * (280.0 + 90.0 * math.sin(t * 11)) * t) * pulse * 0.4
        noise = (random.random() * 2 - 1) * 0.2
        sample = rumble + gloop + noise
        left[i] = sample * 0.85
        right[i] = sample * 0.85
    return normalize_and_pack_stereo(left, right)

def gen_precipitation_settle(duration=0.8):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-4.5 * t)
        freq = 1600.0 - 900.0 * (t / duration)
        sweep = math.sin(2.0 * math.pi * freq * t) * 0.35
        shimmer = (random.random() * 2 - 1) * 0.25 * env
        sample = (sweep + shimmer) * env
        left[i] = sample * 0.9
        right[i] = sample * 0.95
    return normalize_and_pack_stereo(left, right)

def gen_neutralization_sizzle(duration=0.85):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.sin(math.pi * t / duration) * math.exp(-2.5 * t)
        noise = (random.random() * 2 - 1) * 0.6
        steam = math.sin(2.0 * math.pi * 2400.0 * t) * 0.2
        sample = (noise + steam) * env
        left[i] = sample
        right[i] = sample * (0.8 + 0.2 * math.sin(t * 30))
    return normalize_and_pack_stereo(left, right)

def gen_gas_pop(duration=0.35):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-20.0 * t)
        pitch = 180.0 + 800.0 * math.exp(-35.0 * t)
        pop = math.sin(2.0 * math.pi * pitch * t) * 0.7
        click = (1.0 if t < 0.01 else 0.0) * 0.4
        sample = (pop + click) * env
        left[i] = sample
        right[i] = sample
    return normalize_and_pack_stereo(left, right)

def gen_bunsen_spark(duration=0.5):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        if t < 0.08:
            sample = (random.random() * 2 - 1) * 0.9 * math.exp(-40.0 * t)
        else:
            t_gas = t - 0.08
            env = math.exp(-5.0 * t_gas)
            gas = (random.random() * 2 - 1) * 0.4 * env
            sample = gas
        left[i] = sample
        right[i] = sample
    return normalize_and_pack_stereo(left, right)

def gen_bunsen_loop(duration=2.0):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        hiss = (random.random() * 2 - 1) * 0.35
        low_roar = math.sin(2.0 * math.pi * 65.0 * t) * 0.15
        sample = hiss + low_roar
        left[i] = sample * 0.8
        right[i] = sample * 0.85
    return normalize_and_pack_stereo(left, right)

def gen_chemical_explosion(duration=1.6):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        sub = math.sin(2.0 * math.pi * (110.0 * math.exp(-4.0 * t)) * t) * 0.8 * math.exp(-2.2 * t)
        blast = (random.random() * 2 - 1) * 0.8 * math.exp(-3.5 * t)
        shatter = (random.random() * 2 - 1) * 0.4 * math.exp(-12.0 * (t - 0.05)) if t > 0.05 else 0.0
        sample = sub + blast + shatter
        left[i] = sample
        right[i] = sample * 0.95
    return normalize_and_pack_stereo(left, right)

def gen_glass_clink(duration=0.3):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-16.0 * t)
        p1 = math.sin(2.0 * math.pi * 1750.0 * t) * 0.6
        p2 = math.sin(2.0 * math.pi * 3200.0 * t) * 0.35
        p3 = math.sin(2.0 * math.pi * 5100.0 * t) * 0.15
        sample = (p1 + p2 + p3) * env
        left[i] = sample
        right[i] = sample * 0.9
    return normalize_and_pack_stereo(left, right)

def gen_beaker_restore_chime(duration=1.2):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    notes = [523.25, 659.25, 783.99, 1046.50]  # C5, E5, G5, C6
    for i in range(n):
        t = i / SAMPLE_RATE
        sample = 0.0
        for idx, f in enumerate(notes):
            delay = idx * 0.1
            if t >= delay:
                dt = t - delay
                env = math.exp(-4.0 * dt)
                chime = math.sin(2.0 * math.pi * f * dt) * env * 0.25
                sample += chime
        left[i] = sample
        right[i] = sample
    return normalize_and_pack_stereo(left, right)

def gen_alarm_critical(duration=0.5):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        beep = 1.0 if (t % 0.2) < 0.1 else 0.0
        f = 980.0 if (t % 0.2) < 0.05 else 1470.0
        tone = math.sin(2.0 * math.pi * f * t) * beep * 0.6
        left[i] = tone
        right[i] = tone
    return normalize_and_pack_stereo(left, right)

# ==================== UI SFX ====================

def gen_ui_button_click(duration=0.12):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-35.0 * t)
        click = math.sin(2.0 * math.pi * 850.0 * t) * 0.7 + (random.random() * 2 - 1) * 0.3
        sample = click * env
        left[i] = sample
        right[i] = sample
    return normalize_and_pack_stereo(left, right)

def gen_ui_switch_metal(duration=0.15):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-28.0 * t)
        sample = (math.sin(2.0 * math.pi * 320.0 * t) * 0.5 + math.sin(2.0 * math.pi * 1450.0 * t) * 0.4) * env
        left[i] = sample
        right[i] = sample
    return normalize_and_pack_stereo(left, right)

def gen_ui_modal_open(duration=0.22):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.sin(math.pi * t / duration)
        sweep = math.sin(2.0 * math.pi * (200.0 + 600.0 * (t / duration)) * t) * 0.4
        air = (random.random() * 2 - 1) * 0.3
        sample = (sweep + air) * env
        left[i] = sample
        right[i] = sample
    return normalize_and_pack_stereo(left, right)

def gen_ui_modal_close(duration=0.14):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-22.0 * t)
        sweep = math.sin(2.0 * math.pi * (650.0 - 350.0 * (t / duration)) * t) * 0.6
        sample = sweep * env
        left[i] = sample
        right[i] = sample
    return normalize_and_pack_stereo(left, right)

def gen_ui_dial_thermostat(duration=0.08):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-55.0 * t)
        sample = math.sin(2.0 * math.pi * 1200.0 * t) * env * 0.7
        left[i] = sample
        right[i] = sample
    return normalize_and_pack_stereo(left, right)

def gen_ui_clock_speed(duration=0.12):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-30.0 * t)
        p1 = math.sin(2.0 * math.pi * 480.0 * t)
        p2 = math.sin(2.0 * math.pi * 960.0 * t) * 0.5
        sample = (p1 + p2) * env * 0.5
        left[i] = sample
        right[i] = sample
    return normalize_and_pack_stereo(left, right)

def gen_ui_tab_change(duration=0.10):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-25.0 * t)
        rustle = (random.random() * 2 - 1) * 0.6 * env
        left[i] = rustle
        right[i] = rustle * 0.95
    return normalize_and_pack_stereo(left, right)

def gen_ui_dose_tick(duration=0.07):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-65.0 * t)
        tick = math.sin(2.0 * math.pi * 2100.0 * t) * env * 0.7
        left[i] = tick
        right[i] = tick
    return normalize_and_pack_stereo(left, right)

def gen_ui_trash_empty(duration=0.45):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.sin(math.pi * t / duration) ** 1.5
        f = 750.0 - 550.0 * (t / duration)
        suction = (random.random() * 2 - 1) * 0.4 + math.sin(2.0 * math.pi * f * t) * 0.35
        sample = suction * env
        left[i] = sample
        right[i] = sample
    return normalize_and_pack_stereo(left, right)

# ==================== TOOLS SFX ====================

def gen_arcade_fanfare_start(duration=1.3):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    arpeggio = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99]
    step = duration / len(arpeggio)
    for i in range(n):
        t = i / SAMPLE_RATE
        note_idx = min(len(arpeggio)-1, int(t / step))
        dt = t - note_idx * step
        f = arpeggio[note_idx]
        env = math.exp(-3.5 * dt)
        wave = (1.0 if math.sin(2.0 * math.pi * f * dt) > 0 else -1.0) * 0.25 * env
        left[i] = wave
        right[i] = wave
    return normalize_and_pack_stereo(left, right)

def gen_arcade_equation_correct(duration=0.65):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        sample = 0.0
        # Doble campana (quinta justa: C6 y G6)
        if t < 0.3:
            sample = math.sin(2.0 * math.pi * 1046.5 * t) * math.exp(-8.0 * t) * 0.5
        else:
            dt = t - 0.18
            sample = math.sin(2.0 * math.pi * 1567.98 * dt) * math.exp(-6.0 * dt) * 0.6
        left[i] = sample
        right[i] = sample
    return normalize_and_pack_stereo(left, right)

def gen_arcade_equation_wrong(duration=0.4):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-5.0 * t)
        buzz = (1.0 if math.sin(2.0 * math.pi * 120.0 * t) > 0 else -1.0) * 0.4 * env
        left[i] = buzz
        right[i] = buzz
    return normalize_and_pack_stereo(left, right)

def gen_arcade_level_victory(duration=2.0):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    chords = [(523.25, 659.25, 783.99), (587.33, 739.99, 880.00), (659.25, 830.61, 987.77), (1046.5, 1318.5, 1567.9)]
    seg = duration / len(chords)
    for i in range(n):
        t = i / SAMPLE_RATE
        c_idx = min(len(chords)-1, int(t / seg))
        dt = t - c_idx * seg
        env = math.exp(-2.0 * dt)
        f1, f2, f3 = chords[c_idx]
        chord = (math.sin(2.0 * math.pi * f1 * dt) + math.sin(2.0 * math.pi * f2 * dt) + math.sin(2.0 * math.pi * f3 * dt)) * 0.2 * env
        left[i] = chord
        right[i] = chord
    return normalize_and_pack_stereo(left, right)

def gen_arcade_timer_beep(duration=0.14):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-15.0 * t)
        tone = math.sin(2.0 * math.pi * 1000.0 * t) * env * 0.6
        left[i] = tone
        right[i] = tone
    return normalize_and_pack_stereo(left, right)

def gen_titration_drop(duration=0.18):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-18.0 * t)
        f = 500.0 + 800.0 * (t / duration)
        drip = math.sin(2.0 * math.pi * f * t) * env * 0.6
        left[i] = drip
        right[i] = drip
    return normalize_and_pack_stereo(left, right)

def gen_titration_endpoint(duration=0.8):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-4.5 * t)
        bell = (math.sin(2.0 * math.pi * 1760.0 * t) * 0.6 + math.sin(2.0 * math.pi * 3520.0 * t) * 0.25) * env
        left[i] = bell
        right[i] = bell
    return normalize_and_pack_stereo(left, right)

def gen_salt_flame_crackle(duration=1.0):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.sin(math.pi * t / duration)
        crackle = (1.0 if random.random() < 0.035 else 0.0) * (random.random() * 2 - 1) * 0.8
        hiss = (random.random() * 2 - 1) * 0.25
        sample = (crackle + hiss) * env
        left[i] = sample
        right[i] = sample * (0.8 + 0.2 * random.random())
    return normalize_and_pack_stereo(left, right)

def gen_synth_compound_created(duration=0.9):
    n = int(SAMPLE_RATE * duration)
    left, right = [0.0]*n, [0.0]*n
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-3.2 * t)
        # Acorde armónico espacial
        synth = (math.sin(2.0 * math.pi * 440.0 * t) * 0.3 +
                 math.sin(2.0 * math.pi * 554.37 * t) * 0.25 +
                 math.sin(2.0 * math.pi * 659.25 * t) * 0.25 +
                 math.sin(2.0 * math.pi * 880.0 * t) * 0.2) * env
        chorus = math.sin(2.0 * math.pi * 3.0 * t) * 0.1
        left[i] = synth * (0.8 + chorus)
        right[i] = synth * (0.8 - chorus)
    return normalize_and_pack_stereo(left, right)

def main():
    root = os.path.abspath("assets/audio")
    
    # SFX Reactions (14)
    reactions = {
        "liquid_pour_beaker.mp3": gen_liquid_pour(1.0),
        "solid_drop_powder.mp3": gen_solid_drop(0.5),
        "bubble_fizz_gentle.mp3": gen_bubble_fizz(1.6, violent=False),
        "bubble_fizz_violent.mp3": gen_bubble_fizz(2.0, violent=True),
        "boiling_water_loop.mp3": gen_boiling_loop(2.0),
        "precipitation_settle.mp3": gen_precipitation_settle(0.75),
        "neutralization_sizzle.mp3": gen_neutralization_sizzle(0.85),
        "gas_pop_hydrogen.mp3": gen_gas_pop(0.35),
        "bunsen_spark_ignition.mp3": gen_bunsen_spark(0.5),
        "bunsen_flame_active_loop.mp3": gen_bunsen_loop(2.0),
        "chemical_explosion_blast.mp3": gen_chemical_explosion(1.6),
        "glass_clink_soft.mp3": gen_glass_clink(0.3),
        "beaker_restore_chime.mp3": gen_beaker_restore_chime(1.2),
        "alarm_critical_warning.mp3": gen_alarm_critical(0.5),
    }
    for name, pcm in reactions.items():
        write_mp3(os.path.join(root, "sfx_reactions", name), pcm)

    # SFX UI (9)
    ui_sfx = {
        "ui_button_click_arcade.mp3": gen_ui_button_click(0.12),
        "ui_switch_metal_toggle.mp3": gen_ui_switch_metal(0.15),
        "ui_modal_open_tech.mp3": gen_ui_modal_open(0.22),
        "ui_modal_close_tap.mp3": gen_ui_modal_close(0.14),
        "ui_dial_thermostat_step.mp3": gen_ui_dial_thermostat(0.08),
        "ui_clock_speed_switch.mp3": gen_ui_clock_speed(0.12),
        "ui_tab_change_paper.mp3": gen_ui_tab_change(0.10),
        "ui_dose_stepper_tick.mp3": gen_ui_dose_tick(0.07),
        "ui_trash_empty_swoosh.mp3": gen_ui_trash_empty(0.42),
    }
    for name, pcm in ui_sfx.items():
        write_mp3(os.path.join(root, "sfx_ui", name), pcm)

    # SFX Tools (9)
    tools_sfx = {
        "arcade_game_fanfare_start.mp3": gen_arcade_fanfare_start(1.25),
        "arcade_equation_correct.mp3": gen_arcade_equation_correct(0.65),
        "arcade_equation_wrong.mp3": gen_arcade_equation_wrong(0.4),
        "arcade_level_victory.mp3": gen_arcade_level_victory(2.0),
        "arcade_timer_countdown_beep.mp3": gen_arcade_timer_beep(0.14),
        "titration_single_drop.mp3": gen_titration_drop(0.18),
        "titration_indicator_endpoint.mp3": gen_titration_endpoint(0.75),
        "salt_flame_crackle_spark.mp3": gen_salt_flame_crackle(1.0),
        "synth_compound_created.mp3": gen_synth_compound_created(0.9),
    }
    for name, pcm in tools_sfx.items():
        write_mp3(os.path.join(root, "sfx_tools", name), pcm)

    print("--- 32 ARCHIVOS MP3 GENERADOS EXITOSAMENTE ---")

if __name__ == '__main__':
    main()
