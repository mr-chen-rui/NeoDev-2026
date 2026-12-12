<script lang="ts">
	let {
		onLogin,
	}: { onLogin: (email: string, password: string) => Promise<void> } =
		$props();
	let email = $state("");
	let password = $state("");
	let busy = $state(false);
	let error = $state("");

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		error = "";
		try {
			await onLogin(email.trim(), password);
		} catch (cause) {
			error = cause instanceof Error ? cause.message : "Sign in failed.";
		} finally {
			busy = false;
		}
	}
</script>

<main
	class="grid min-h-screen place-items-center bg-[var(--color-canvas)] px-4 py-10"
>
	<section
		class="w-full max-w-[420px] rounded-[16px] border border-[var(--color-palette-e1e7e2)] bg-white p-7 shadow-sm sm:p-9"
	>
		<div class="mb-7 flex items-center gap-3">
			<img src="/icon.png" alt="" class="h-9 w-9 object-contain" />
			<span
				class="display-font text-[15px] font-extrabold tracking-[0.04em] text-[var(--color-palette-24312d)]"
			>
				NeoLearn
			</span>
		</div>
		<p
			class="mb-1 text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--color-palette-78867e)]"
		>
			Welcome back
		</p>
		<h1
			class="display-font text-[27px] font-bold text-[var(--color-ink-strong)]"
		>
			Sign in to your classroom
		</h1>
		<form class="mt-6 space-y-4" onsubmit={submit}>
			<label
				class="block text-[11px] font-semibold text-[var(--color-palette-56645d)]"
			>
				Email
				<input
					bind:value={email}
					type="email"
					autocomplete="username"
					required
					class="mt-1.5 block w-full rounded-md border border-[var(--color-palette-dfe5e0)] px-3 py-2.5 text-[13px] outline-none focus:border-[var(--color-palette-57927e)]"
				/>
			</label>
			<label
				class="block text-[11px] font-semibold text-[var(--color-palette-56645d)]"
			>
				Password
				<input
					bind:value={password}
					type="password"
					autocomplete="current-password"
					required
					class="mt-1.5 block w-full rounded-md border border-[var(--color-palette-dfe5e0)] px-3 py-2.5 text-[13px] outline-none focus:border-[var(--color-palette-57927e)]"
				/>
			</label>
			{#if error}<p
					class="rounded-md bg-[var(--color-palette-fff1ed)] px-3 py-2 text-[12px] text-[var(--color-palette-a94834)]"
					role="alert"
				>
					{error}
				</p>{/if}
			<button
				disabled={busy}
				class="w-full rounded-full bg-[var(--color-brand)] px-4 py-3 text-[12px] font-bold text-white hover:bg-[var(--color-brand-hover)] disabled:opacity-60"
			>
				{busy ? "Signing in…" : "Sign in"}
			</button>
		</form>
		<p class="mt-5 text-center text-[12px] text-(--color-palette-718078)">
			Don't have an account already?
			<a class="font-semibold text-brand hover:underline" href="/signup">
				Sign up
			</a>
		</p>
	</section>
</main>

<style>
	.login-button {
		width: 100%;
		border: 0;
		border-radius: 5px;
		background: var(--color-brand);
		padding: 0.75rem 1rem;
		color: white;
		font-size: 12px;
		font-weight: 700;
		cursor: pointer;
		transition: background-color 1s ease, opacity 1s ease, transform 1s ease;
	}

	.login-button:hover:not(:disabled) {
		background: var(--color-brand-hover);
		transform: translateY(-2px);
	}

	.login-button:focus-visible {
		outline: 2px solid var(--color-palette-57927e);
		outline-offset: 2px;
	}

	.login-button:disabled {
		cursor: wait;
		opacity: 0.6;
	}
</style>
