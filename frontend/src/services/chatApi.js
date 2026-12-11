export async function sendChatMessage(messages, signal){
    const respose = await fetch('/api/chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true ',
        },
        body: JSON.stringify({messages}),signal,
    });

    if(!respose.ok){
        throw new Error(`Server Error (${respose.status})`);
    }

    return respose.text();
}