<script generics="T">
  import "./DataTable.css";

  /** @type {{
   * data: T[], mobile: boolean, columns: string[], className: string,
   * row: import("svelte").Snippet<[T]>, right?: number,
   * header?: import("svelte").Snippet<[string, number]>,
   * key?: (item: T) => unknown
   * }} */
  let {
    data,
    mobile,
    columns,
    className,
    row,
    right = columns.length,
    header,
    key = (item) => item,
  } = $props();
</script>

{#if mobile}
  <div class="card-list">
    {#each data as item (key(item))}
      {@render row(item)}
    {/each}
  </div>
{:else}
  <div class="table-container {className}">
    <table class="table">
      <thead>
        <tr>
          {#each columns as label, i (label)}
            <th scope="col" class:align-right={i >= right}>
              {#if header}{@render header(label, i)}{:else}{label}{/if}
            </th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each data as item (key(item))}
          <tr>{@render row(item)}</tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
