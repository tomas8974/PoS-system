# /lab-2
Running the project 
\*Note, you need the correct .env variables to run the project sorry :(

## LOCAL
On:
```sh
docker compose --profile local up --build
```
Off:
```sh
docker compose --profile local down -v
```

## Remote
On: 
```sh
docker compose up --build
```
Off:
```sh
docker compose down -v
```
