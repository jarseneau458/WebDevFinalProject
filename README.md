## TopicChat
https://webdevfinalproject-2hwp.onrender.com

Website that uses WebSockets where users can vote on different topics and chat about them (currently: only 3: Sports, Music, Cars)
There is an admin role that can change what category is being discussed. In the chatroom, at the top of the page, it will show the current topic that is being discussed.
When the topic is changed, it will update in the chatroom and the homepage to inform the user. 

## James
I designed th different pages with which buttons each page should have and what pages they should link to . The CSS and html was mostly generated with AI. I added the routes for the pages,the authentication, and the database functionality in routes/users, which I used from previous demos. AI helped me create the get and post routes for the topics.AI also helped in bin/www with the showTopic and putting it into json format to add it to the message that gets sent by the websocket. In homepageAdmin.js, AI helped with the changeCatergory() function. In displayUpdatedCatergories(), AI helped with setting up fetching the data from the routes and I used the code from chat.js to create a new WebSocket for the homepage. 
