<script>
  import { mdiArrowLeft, mdiArrowRight, mdiCubeOutline } from "@mdi/js";
  import {
    AppAnchorButton,
    DataCard,
    DetailList,
  } from "#lib/components/index.js";
  import { Icon, ProgressBar } from "@duskit/components";
  import { formatDuskExact } from "#lib/dusk/currency/index.js";
  import { formatDateTime } from "#lib/dusk/date/index.js";
  import { formatJson, parseJson } from "#lib/dusk/json/index.js";
  import { createValueFormatter, formatNumber } from "#lib/dusk/value/index.js";
  import "./BlockDetails.css";

  /** @type {LoadState & {data:Block|null, payload:string|null}} */
  let { data, payload, ...load } = $props();

  const gasPriceFormatter = createValueFormatter("en", 0, 2);
</script>

<DataCard
  {...load}
  {data}
  className="block-details detail-page"
  title="Block"
  variant="detail"
>
  {#if data}
    {@const { header, transactions } = data}
    {@const count = transactions.data.length}
    {@const { gasUsed, gasLimit, averageGasPrice } = transactions.stats}

    <!-- The block's height, when it came and what it holds; the blocks beside it. -->
    <div class="block-summary detail-summary">
      <span aria-hidden="true" class="row-icon"
        ><Icon path={mdiCubeOutline} /></span
      >
      <p class="block-summary-lines summary-lines">
        <span class="block-summary-text summary-text"
          >Block {formatNumber(header.height)}</span
        >
        <span class="block-summary-meta summary-meta">
          {formatDateTime(header.date)}
          <span aria-hidden="true">·</span>
          {formatNumber(count)}
          {count === 1 ? "transaction" : "transactions"}
        </span>
      </p>
      <nav aria-label="Blocks beside it" class="block-nav">
        <AppAnchorButton
          aria-label="Previous block"
          className="block-list-anchor"
          href="/blocks/block?id={header.prevblockhash}"
          icon={{ path: mdiArrowLeft }}
          disabled={!header.prevblockhash || header.height === 0}
          variant="secondary"
        />
        <AppAnchorButton
          aria-label="Next block"
          className="block-list-anchor"
          href="/blocks/block?id={header.nextblockhash}"
          icon={{ path: mdiArrowRight }}
          disabled={!header.nextblockhash}
          variant="secondary"
        />
      </nav>
    </div>

    {#snippet gas()}
      {formatNumber(gasUsed)} of {formatNumber(gasLimit)}
      <ProgressBar
        aria-label="Gas Used"
        className="block-gas-used"
        value={gasLimit ? (Number(gasUsed) / Number(gasLimit)) * 100 : 0}
      />
    {/snippet}
    <DetailList
      rows={[
        { term: "Hash", raw: header.hash, copy: "block hash" },
        {
          term: "Reward",
          value: `${formatDuskExact(header.reward)} DUSK`,
          help: "The reward allocated to the block generator can fluctuate between 70-80% of the total reward and the flexible 10% can end up being burnt if there's no unanimous vote on a block",
        },
        { term: "Fees", value: `${formatDuskExact(header.feespaid)} DUSK` },
        {
          term: "Gas used",
          value: gas,
          help: "The gas the block's transactions used, of the most a block can hold",
        },
        {
          term: "Average gas price",
          value: `${gasPriceFormatter(averageGasPrice)} LUX`,
        },
      ]}
    />
    <DetailList
      technical
      rows={[
        {
          term: "State root hash",
          raw: header.statehash,
          copy: "state root hash",
        },
        {
          term: "Header",
          toggle: "block header",
          payload: () => (payload ? formatJson(parseJson(payload)) : "—"),
        },
      ]}
    />
  {/if}
</DataCard>
