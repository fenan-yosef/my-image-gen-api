export interface Env {
	AI: Ai;
}

/**
 * A helper function to convert the raw image (Uint8Array) into a Base64 string.
 * This is what lets us safely put the image data inside a JSON response.
 */
function arrayBufferToBase64(buffer: Uint8Array): string {
	let binary = '';
	const len = buffer.byteLength;
	for (let i = 0; i < len; i++) {
		binary += String.fromCharCode(buffer[i]);
	}
	return btoa(binary);
}

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {

		try {
			// 1. Check method
			if (request.method !== 'POST') {
				return new Response('Method Not Allowed. Use POST.', { status: 405 });
			}

			// 2. Get prompt from JSON
			let userPrompt: string;
			try {
				const body: { prompt?: string } = await request.json();
				if (!body.prompt) {
					throw new Error('No prompt provided');
				}
				userPrompt = body.prompt;
			} catch (e) {
				return new Response('Invalid request. Body must be JSON with a "prompt" key.', { status: 400 });
			}

			// 3. Define model and inputs
			const model = '@cf/stabilityai/stable-diffusion-xl-base-1.0'; // Using the high-quality one
			const inputs = {
				prompt: userPrompt,
			};

			console.log(`Running model ${model} with prompt: "${userPrompt}"`);

			// 4. Run the AI model
			const imageResponse: Uint8Array = await env.AI.run(model, inputs);

			// --- 5. NEW RESPONSE LOGIC ---

			// First, convert the raw image to a Base64 string
			const imageBase64 = arrayBufferToBase64(imageResponse);

			// Now, build our new JSON response object
			const jsonResponse = {
				message: "Image generated successfully!",
				prompt_used: userPrompt,
				model_used: model,
				image_base64: imageBase64,
				generated_at: new Date().toISOString()
			};

			// Return the JSON object as the response
			return new Response(JSON.stringify(jsonResponse), {
				headers: {
					'Content-Type': 'application/json',
					'Access-Control-Allow-Origin': '*' // Good to add for CORS
				},
			});

		} catch (e) {
			console.error('Worker failed:', e);
			const errorMessage = (e instanceof Error) ? e.message : String(e);
			return new Response(`Worker failed: ${errorMessage}`, { status: 500 });
		}
	},
} satisfies ExportedHandler<Env>;