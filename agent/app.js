import { createTimeline, addEntry, mergeTimelines } from './lib/timeline.js';
import { loadTimeline, saveTimeline } from './lib/timeline-store.js';

export default {
  globalData: {
    timeline: createTimeline(),
  },

  onLaunch() {
    loadTimeline().then((stored) => {
      this.globalData.timeline = mergeTimelines(stored, this.globalData.timeline);
    });
  },

  record(text, at = Date.now()) {
    this.globalData.timeline = addEntry(this.globalData.timeline, at, text);
    saveTimeline(this.globalData.timeline);
  },

  clearTimeline() {
    this.globalData.timeline = createTimeline();
    saveTimeline(this.globalData.timeline);
  },
};
