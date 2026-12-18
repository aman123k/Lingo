import { SurveyResponses } from "../interface/interface";

const STATE_KEY = "githubOAuthState";

/**
 * Starts GitHub sign-in.
 * - scope "user:email" lets the server read the account's verified primary email.
 * - a random `state` is checked on return, so another site can't log the user into an attacker's account.
 */
export const startGithubLogin = (surveyRes?: SurveyResponses) => {
  const clientId = process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID;
  const state = crypto.randomUUID();
  sessionStorage.setItem(STATE_KEY, state);
  if (surveyRes) localStorage.setItem("surveyRes", JSON.stringify(surveyRes));

  const params = new URLSearchParams({
    client_id: clientId ?? "",
    scope: "read:user user:email",
    state,
  });
  window.location.assign(`https://github.com/login/oauth/authorize?${params.toString()}`);
};

/** Returns true (once) when the `state` GitHub sent back matches the one we stored. */
export const consumeGithubState = (returned: string | null) => {
  const expected = sessionStorage.getItem(STATE_KEY);
  sessionStorage.removeItem(STATE_KEY);
  return Boolean(expected && returned && expected === returned);
};
