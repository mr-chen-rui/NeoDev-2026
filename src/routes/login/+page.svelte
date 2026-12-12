<script lang="ts">
	import { goto } from '$app/navigation';
	import LoginForm from '../../lib/LoginForm.svelte';
	import { apiRequest, saveToken, type ApiUser } from '../../lib/backend-api';

	async function signIn(email: string, password: string) {
		const { token } = await apiRequest<{ user: ApiUser; token: string }>(
			'/auth/login',
			{ method: 'POST', body: JSON.stringify({ email, password }) },
			null
		);
		saveToken(token);
		await goto('/class/');
	}
</script>

<svelte:head>
	<title>Sign in - NeoLearn</title>
</svelte:head>

<LoginForm onLogin={signIn} />
