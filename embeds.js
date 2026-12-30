// Share one official loader across tab changes. A blocked script leaves the
// linked excerpts in place without making another request for every post.
let loading;

function widgets() {
  if (window.twttr?.widgets?.createTweet) return Promise.resolve(window.twttr.widgets);
  loading ??= new Promise((resolve, reject) => {
    const api = (window.twttr ??= {});
    api._e ??= [];
    api.ready ??= (callback) => api._e.push(callback);
    api.ready((twitter) => resolve(twitter.widgets));

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://platform.twitter.com/widgets.js";
    script.onerror = reject;
    document.head.append(script);
  });
  return loading;
}

function bounded(promise) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(reject, 20000);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function embed(card) {
  const mount = card.querySelector(".tweet-slot");
  try {
    const tools = await bounded(widgets());
    if (!mount.isConnected) return;
    const tweet = await bounded(
      tools.createTweet(card.dataset.tweetId, mount, {
        align: "center",
        conversation: "none",
        dnt: true,
        theme: "light",
        width: Math.max(250, Math.min(550, card.clientWidth)),
      }),
    );

    // A blocked iframe may exist without ever displaying the post.
    if (tweet && mount.contains(tweet)) {
      for (let n = 0; n < 50 && mount.isConnected; n++) {
        if (tweet.offsetWidth > 0 && tweet.offsetHeight > 40) {
          card.classList.add("is-embedded");
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
  } catch {
    // Keep the fallback even on timeout; detach any late widget below.
  }
  mount.remove();
}

const observer =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries) => {
          for (const { target, isIntersecting } of entries) {
            if (!isIntersecting || !target.isConnected) continue;
            observer.unobserve(target);
            embed(target);
          }
        },
        { rootMargin: "450px 0px" },
      )
    : null;

export function observePosts(panel) {
  observer?.disconnect();
  for (const card of panel.querySelectorAll("[data-tweet-id]")) {
    if (observer) observer.observe(card);
    else embed(card);
  }
}
