<script>
  import { mdiMagnify } from "@mdi/js";

  import { page } from "$app/state";

  import { Button, Textbox } from "@duskit/components";
  import { isDuskName, resolveDuskName } from "#lib/dusk-domains/index.js";
  import { goto, searchQueryOf } from "#lib/navigation/index.js";
  import { duskAPI } from "#lib/services/index.js";

  import explainSearchMiss from "./explainSearchMiss";
  import "./SearchField.css";

  /** @type {{onInvalid:(miss:SearchMiss)=>void}} */
  let { onInvalid } = $props();
  let value = $state("");

  /** @type {Textbox<any>} */
  let field;

  /**
   * The searches made so far: only the latest one's answer counts, so a
   * slow miss can't stand in for a newer search's page.
   */
  let searches = 0;

  /**
   * Searches for the given text, as if typed in the box.
   *
   * @param {string} query
   */
  export function search(query) {
    value = query;
    submitHandler();
  }

  /** Drops the answers of the searches in flight, as after leaving the page. */
  export function cancel() {
    searches += 1;
  }

  /** Puts the cursor in the search box. */
  export function focus() {
    field.focus();
  }

  // Only the most recent submission may open a page or report a miss.
  async function submitHandler() {
    const query = value.trim();
    const current = ++searches;
    if (!query) return;
    const byName = isDuskName(query);
    let path;
    try {
      if (byName) {
        const address = await resolveDuskName(query);
        path = `/accounts/?key=${address}&name=${encodeURIComponent(query.toLowerCase())}`;
      } else if (/^[a-zA-Z0-9]+$/.test(query)) {
        const result = await duskAPI.search(query);
        if (result) {
          const { type, id } = result;
          path =
            type === "account"
              ? `/accounts/?key=${id}`
              : `/${type}s/${type}?id=${id}`;
        }
      }
    } catch (error) {
      if (current === searches)
        onInvalid({
          query,
          res:
            byName && error instanceof Error
              ? error
              : new Error("The search failed. Please try again."),
          suggestion: undefined,
        });
      return;
    }
    if (current !== searches) return;
    if (!path) {
      const { message, suggestion } = explainSearchMiss(query);
      onInvalid({ query, res: new Error(message), suggestion });
      return;
    }
    value = "";
    // A hit from a missed search replaces it so Back skips the miss.
    if (searchQueryOf(page.url) === null) goto(path);
    else goto(path, { replaceState: true });
  }
</script>

<form
  onsubmit={(event) => {
    event.preventDefault();
    submitHandler();
  }}
>
  <div class="textbox-button">
    <Textbox
      aria-label="Search by account, block, transaction or .dusk name"
      className="textbox-button__input"
      bind:this={field}
      bind:value
      required
      placeholder="Account, ID, hash or .dusk name"
    />
    <Button
      aria-label="Search"
      type="submit"
      icon={{ path: mdiMagnify, position: "after" }}
      size="default"
      variant="primary"
    />
  </div>
</form>
