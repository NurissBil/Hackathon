(function () {
  'use strict';
  const asArray = (value) => Array.isArray(value) ? value : [];
  const today = () => {
    const date = new Date();
    return date.getFullYear() + '-' + String(date.getMonth()+1).padStart(2,'0') + '-' + String(date.getDate()).padStart(2,'0');
  };
  const daysTo = (value) => value ? (new Date(value+'T00:00:00').getTime()-new Date(today()+'T00:00:00').getTime())/86400000 : null;
  const hasPrice = (item) => Number.isFinite(item.priceAmountKzt) && item.priceAmountKzt >= 0;
  const deadlineOrder = (a,b) => (a.deadline||'9999-12-31').localeCompare(b.deadline||'9999-12-31');
  const safeHttpsUrl = (value) => {
    try { const url = new URL(value); return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password ? url.href : null; }
    catch { return null; }
  };
  async function copyText(text, clipboard) {
    try { if (!clipboard || typeof clipboard.writeText !== 'function') return false; await clipboard.writeText(text); return true; }
    catch { return false; }
  }

  function rankOpportunities(opportunities, preferences) {
    const prefs = preferences || {};
    const interests = asArray(prefs.interests);
    const goals = asArray(prefs.goals);
    const ranked = [];
    asArray(opportunities).forEach((item,index) => {
      if (!item || typeof item !== 'object') return;
      const remaining = daysTo(item.deadline);
      if (item.applicationStatus === 'closed' || item.verificationStatus === 'expired' || (remaining !== null && remaining < 0)) return;
      if (prefs.format && prefs.format !== 'any' && item.format !== prefs.format) return;
      if (item.format === 'offline' || item.format === 'hybrid') {
        if (!prefs.city || !asArray(item.participationLocations).includes(prefs.city)) return;
      }
      if (prefs.budget === 'free' && item.cost !== 'free') return;
      if (prefs.budget === 'affordable') {
        const cap = Number(prefs.maxCostKzt);
        const free = item.cost === 'free';
        const underCap = item.cost === 'paid' && hasPrice(item) && Number.isFinite(cap) && item.priceAmountKzt <= cap;
        if (!free && !underCap) return;
      }

      const matchedInterests = interests.filter((key) => asArray(item.interests).includes(key));
      const matchedGoals = goals.filter((key) => asArray(item.goals).includes(key));
      // If the user supplied a topic or goal, require a catalog-backed topic match.
      if ((interests.length || goals.length) && !matchedInterests.length && !matchedGoals.length) return;

      // Explicit topic/goal matches earn points; unverified records get a reliability penalty
      // and appear in a separate group in the UI.
      let score = item.verificationStatus === 'verified' ? 0 : -3;
      const reasons = [];
      matchedInterests.slice(0,2).forEach((key) => { score += 4; reasons.push({key:'reasonInterest',value:key}); });
      matchedGoals.slice(0,2).forEach((key) => { score += 3; reasons.push({key:'reasonGoal',value:key}); });
      if (prefs.format && prefs.format !== 'any' && item.format === prefs.format) {
        score += 3; reasons.push({key:'reasonFormat',value:item.format});
      }
      if (item.format === 'online' && asArray(item.availabilityRegions).includes('KZ')) {
        score += 3; reasons.push({key:'reasonNationwideOnline'});
      } else if ((item.format === 'offline' || item.format === 'hybrid') && prefs.city && asArray(item.participationLocations).includes(prefs.city)) {
        score += 3; reasons.push({key:'reasonLocation',value:prefs.city});
      }
      if ((prefs.budget === 'free' || prefs.budget === 'affordable') && item.cost === 'free') {
        score += 2; reasons.push({key:prefs.budget === 'free' ? 'reasonFree' : 'reasonFreeWithinBudget'});
      } else if (prefs.budget === 'affordable' && item.cost === 'paid' && hasPrice(item) && item.priceAmountKzt <= Number(prefs.maxCostKzt)) {
        score += 2; reasons.push({key:'reasonWithinBudget',value:item.priceAmountKzt});
      }

      if (Number.isFinite(item.durationDays)) {
        const durationMatches = {hours:item.durationDays <= 1,days:item.durationDays <= 7,weeks:item.durationDays > 1 && item.durationDays <= 31,months:item.durationDays > 31};
        if (prefs.time && prefs.time !== 'any' && durationMatches[prefs.time]) {
          score += 2; reasons.push({key:'reasonDurationMatch',value:prefs.time});
        }
      } else reasons.push({key:'reasonDurationUnknown'});
      if (asArray(item.experienceLevels).length) {
        if (prefs.level && prefs.level !== 'any' && asArray(item.experienceLevels).includes(prefs.level)) {
          score += 2; reasons.push({key:'reasonLevelMatch',value:prefs.level});
        }
      } else reasons.push({key:'reasonLevelUnknown'});
      if (item.ageRange) reasons.push({key:'reasonCheckAgeRange',value:item.ageRange.min+(item.ageRange.max?'-'+item.ageRange.max:'+')});
      else reasons.push({key:'reasonCheckRequirements'});
      if (item.cost === 'unknown') reasons.push({key:'reasonCostUnknown'});
      if (!item.deadline) reasons.push({key:'reasonDeadlineUnknown'});
      if (remaining !== null && remaining >= 0 && remaining <= 14) {
        score += 1; reasons.push({key:'reasonDeadlineSoon'});
      }

      ranked.push({item,score,reasons,sourceIndex:index,confidence:item.verificationStatus === 'verified' ? 'verified' : 'needs_review',matchLevel:score >= 10 ? 'excellent' : score >= 5 ? 'good' : 'possible'});
    });
    return ranked.sort((a,b) =>
      b.score-a.score ||
      deadlineOrder(a.item,b.item) ||
      String(a.item.title && (a.item.title.ru||a.item.title.kk)||'').localeCompare(String(b.item.title && (b.item.title.ru||b.item.title.kk)||''),'ru') ||
      a.sourceIndex-b.sourceIndex
    );
  }
  const storageRead = (key) => { try { return {ok:true,value:window.localStorage.getItem(key)}; } catch { return {ok:false,value:null}; } };
  const storageWrite = (key,value) => { try { window.localStorage.setItem(key,value); return true; } catch { return false; } };
  const storageRemove = (key) => { try { window.localStorage.removeItem(key); return true; } catch { return false; } };
  window.QADAM_RECOMMENDER = Object.freeze({rankOpportunities,storageRead,storageWrite,storageRemove,safeHttpsUrl,copyText});
  window.rankOpportunities = rankOpportunities;
})();

