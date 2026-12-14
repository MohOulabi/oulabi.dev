import type * as T from "three";
import type { StoryControls } from "@/bridges/workshop";
import { sketches as projects } from "@/content/sketches";
import { step } from "@/gl/mill/craft";
import type { Cue, Survey } from "@/gl/types";
import { paper } from "@/gl/workshop/paper";
import { element } from "@/lib/dom";
import { shouldFoldSketch } from "@/lib/journey";
import { matchup, teams } from "@/lib/tournament";

// An illustrative provider accepts two per beat. Hold the extra requests
// in a queue. Arrival times also drive the tiny physical letters on stage.
export function dispatch(n: number, age: number, queued: boolean) {
  if (n >= 2 && !queued) return 0;
  if (queued && n < 2) return 1;
  const beat = queued ? Math.floor(n / 2) - 1 : 0;
  return step(0, 1.04, age - beat * 1.46 - (n % 2) * 0.31);
}

export function theatre(book: T.Group, map: Survey, links: HTMLAnchorElement[]) {
  const spread = element("leaves"),
    title = element("playTitle"),
    first = element("tryOne");
  let publish: StoryControls["showPanel"];
  const invite = element("unfold");
  let request = () => {},
    cue = (_name: string) => {};
  const set = paper(book, () => request());
  const seen = new Set<number>();
  let current = -1,
    requested = -1,
    unfolded = 0,
    prev = 0,
    instant = false,
    focus = false,
    progress = -1,
    missing = false;
  let travelling = 0,
    room = 0,
    age = 20,
    send = 0,
    blue = false,
    edited = false;
  let victors: number[] = [];
  const flights = Array<number>(6).fill(0);

  function render() {
    let a = "",
      b = "",
      note = "";
    const via = map.model.via();
    if (current === 0) {
      a = edited ? "Undo my edit" : via ? "Skip the orchard" : "Add the orchard";
      note = via ? "Mill → Orchard → Market" : "Mill → Market";
    } else if (current === 1) {
      const n = flights.filter((p) => p === 1).length;

      const moving = flights.filter((p) => p > 0 && p < 1).length;
      note =
        send === 0
          ? "Try a limit of two at a time."
          : n === 6
            ? "All six delivered, two at a time."
            : moving
              ? `${n} delivered · ${moving} in transit`
              : `${n} delivered · ${6 - n} waiting`;
      a =
        send === 0
          ? "Send six invoices"
          : moving
            ? "Crossing the valley…"
            : send === 1
              ? "Send the rest in pairs"
              : "Try again";
    } else if (current === 2) {
      note = blue ? "New programme · Seat B12 held" : "Opening night · Seat B12 held";
      a = blue ? "Restore the programme" : "Change the programme";
    } else {
      const pair = matchup(victors);
      note = [
        "Pick a winner · First semi-final",
        "Pick a winner · Second semi-final",
        "Who wins the final?",
        `${teams[victors[2]]} win the cup!`,
      ][victors.length];
      a = teams[pair[0]] || "Play again";
      b = teams[pair[1]] || "";
    }
    publish({
      index: current,
      prompt: note,
      actions: [a, b],
      busy: busy(),
      orchard: via,
      winners: [...victors],
      choose: act,
      close: () => open(-1),
      read: () => {
        reset();
        request();
      },
      next: nextSketch,
    });
  }
  function nextSketch() {
    if (current === projects.length - 1) {
      open(-1);
      window.dispatchEvent(new Event("mill-home"));
    } else open(current + 1);
  }
  function busy() {
    return current === 1 && send > 0 && flights[send === 1 ? 1 : 5] !== 1;
  }
  function act(index: number) {
    if (current < 0 || current !== requested || busy()) return;
    if (current === 0) {
      map.edit(edited ? "undo" : "orchard");
      edited = !edited;
      cue("pencil");
    } else if (current === 1) {
      send = (send + 1) % 3;
      if (send === 0) flights.fill(0);
      cue("binding");
    } else if (current === 2) {
      blue = !blue;
      cue("delivery");
    } else {
      if (victors.length === 3) victors = [];
      else victors.push(matchup(victors)[index]);
      cue(victors.length === 3 ? "delivery" : "apple");
    }
    age = instant ? 20 : 0;
    if ((current !== 3 && current !== 1) || victors.length === 3) seen.add(current);
    render();
    if (index === 1 && victors.length === 3) first.focus({ preventScroll: true });
    request();
  }
  function open(i: number) {
    if (i === requested) return;
    if (i >= 0) {
      if (missing) {
        location.hash = projects[i].id;
        return;
      }
      const end = element("story").offsetHeight - element("viewer").offsetHeight;
      if (Math.abs(scrollY - end) > 1) window.scrollTo({ top: end, behavior: "instant" });
      set.start();
    }
    requested = i;
    focus = true;
    if (requested >= 0) cue("unfold");
    else cue("paperDown");
    request();
  }
  function change(i: number) {
    const prior = current;
    current = i;
    if (i < 0) publish(null);
    document.body.classList.toggle("performing", i >= 0);
    spread.inert = true;
    if (i < 0) {
      links.forEach((link, n) => {
        link.classList.toggle("signed", seen.has(n));
      });
      if (focus && prior >= 0) {
        element("contents").hidden = false;
        links[prior].focus({ preventScroll: true });
      }
      focus = false;
      return;
    }
    send = 0;
    victors = [];
    flights.fill(0);
    edited = false;
    blue = false;
    age = 20;
    progress = -1;
    render();
  }
  function reset() {
    if (current >= 0 || requested >= 0) {
      requested = -1;
      unfolded = room = 0;
      focus = false;
      change(-1);
      set.hide();
    }
    invite.hidden = true;
  }
  function update(
    at: number,
    time: number,
    w: number,
    h: number,
    reduced: boolean,
    paused: boolean,
  ) {
    if (at > 5.55) set.start();
    if (at < 6.23) {
      reset();
      return 0;
    }
    const dt = Math.min(0.1, Math.max(0, time - prev));
    prev = time;
    instant = reduced || paused;
    // Ignore small trackpad corrections. Once the reader leaves, the clock
    // finishes the fold even if scrolling stops halfway to the previous page.
    if (requested >= 0 && shouldFoldSketch(element("story").offsetHeight - h - scrollY, h)) {
      open(-1);
      focus = false;
    }
    if (set.failed() && !missing) {
      missing = true;
      if (requested >= 0) location.hash = projects[requested].id;
      reset();
    }
    if (requested !== current) {
      unfolded = instant ? 0 : Math.max(0, unfolded - dt / 0.56);
      if (unfolded === 0) change(requested);
    }
    const pending = current >= 0 && !set.ready();
    const tip = pending ? "Unfolding…" : "Open a sketch";
    if (invite.textContent !== tip) invite.textContent = tip;
    invite.hidden = at < 6.77 || (current >= 0 && !pending) || missing;
    if (current < 0) {
      room = 0;
      set.hide();
      return 0;
    }

    if (current === requested && set.ready())
      unfolded = instant ? 1 : Math.min(1, unfolded + dt / (room === 1 ? 0.93 : 1.26));
    if (requested < 0) room = Math.min(room, unfolded);
    else room = Math.max(unfolded, room);
    age = instant ? 20 : age + dt;
    if (current === 1 && send > 0) {
      for (let n = 0; n < 6; n++) flights[n] = dispatch(n, age, send === 2);
      const total = flights.filter((v) => v === 1).length;
      const inFlight = flights.filter((v) => v > 0 && v < 1).length;
      if (total !== progress || travelling !== inFlight) {
        travelling = inFlight;
        if (total > progress && total > 0) cue(total === 6 ? "delivery" : "latch");
        if (total === 6) seen.add(current);
        progress = total;
        render();
      }
    }
    const amount = unfolded;
    set.draw(
      amount,
      reduced ? 0 : time,
      current,
      { room: room, age, blue, orchard: map.model.via(), victors, flights },
      w,
      h,
    );
    const alpha = step(0.55, 0.91, amount);
    spread.style.opacity = String(alpha);
    spread.inert = alpha < 0.95;
    if (focus && alpha >= 0.95 && requested === current) {
      focus = false;
      title.focus({ preventScroll: true });
    }
    return step(0.0, 0.84, room);
  }
  return {
    reset,
    update,
    active: () => current >= 0,
    attach(schedule: () => void, sound: Cue, controls: StoryControls) {
      publish = controls.showPanel;
      request = schedule;
      cue = sound;
      links.forEach((a, i) => {
        a.addEventListener(
          "click",
          (e) => {
            if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || missing) return;
            e.preventDefault();
            open(i);
          },
          { signal: controls.signal },
        );
      });
      window.addEventListener(
        "keydown",
        (e) => {
          if (
            current < 0 ||
            e.defaultPrevented ||
            e.ctrlKey ||
            e.altKey ||
            e.metaKey ||
            scrollY > element("story").offsetHeight - element("viewer").offsetHeight + 8
          )
            return;
          if (e.key === "Escape" && !document.body.classList.contains("clean")) {
            e.preventDefault();
            open(-1);
          } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            if (!e.repeat) open((current + (e.key === "ArrowLeft" ? 3 : 1)) % 4);
          }
        },
        { capture: true, signal: controls.signal },
      );
    },
  };
}
