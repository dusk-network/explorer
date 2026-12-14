<script>
  import "./FullValue.css";
  /** @type {{value:string, evm?:boolean}} */
  let { value, evm = false } = $props();

  // The ends set apart, to compare at a glance: those its short form keeps.
  const [first, last] = $derived(evm ? [6, 4] : [6, 6]);
  const [head, middle, tail] = $derived(
    value.length > first + last
      ? [value.slice(0, first), value.slice(first, -last), value.slice(-last)]
      : ["", value, ""],
  );
</script>

<!--
  As the web wallet shows them: the first and last characters in the text's
  colour, the middle muted and free to wrap, and the end never split.
-->
<span class="full-value"
  ><b class="full-value__end">{head}</b><span class="full-value__middle"
    >{middle}</span
  ><b class="full-value__end full-value__tail">{tail}</b></span
>
