// gestionnaire des entités du jeu

#include "Game/EntityManager.h"

AEntityManager::AEntityManager()
{
	PrimaryActorTick.bCanEverTick = false;
}

void AEntityManager::BeginPlay()
{
	Super::BeginPlay();

	// abonnement aux events du network manager
	if (ANetworkManager::Instance)
	{
		ANetworkManager::Instance->OnEntityCreated.AddUObject(this, &AEntityManager::OnEntityCreated);
		ANetworkManager::Instance->OnEntityUpdated.AddUObject(this, &AEntityManager::OnEntityUpdated);
		ANetworkManager::Instance->OnEntityDeleted.AddUObject(this, &AEntityManager::OnEntityDeleted);
		ANetworkManager::Instance->OnEntityMoved.AddUObject(this, &AEntityManager::OnEntityMoved);
	}

	// Spawn du terrain (Map) pour matcher le client
	FEntityState MapState;
	MapState.Id = -999; // ID spécial pour la map
	MapState.ModelPath = "maps/1.glb";
	MapState.Scale = 1.0f;
	// Client: position={[0, -1, 0]} (Y=-1m) -> Unreal: Z=-100cm
	MapState.Position = FVector(0, 0, -1.0f);
	MapState.Rotation = FRotator::ZeroRotator;
	MapState.Velocity = FVector::ZeroVector;
	MapState.Destination = MapState.Position;
	
	OnEntityCreated(MapState);
}

void AEntityManager::EndPlay(const EEndPlayReason::Type EndPlayReason)
{
	// désabonnement des events
	if (ANetworkManager::Instance)
	{
		ANetworkManager::Instance->OnEntityCreated.RemoveAll(this);
		ANetworkManager::Instance->OnEntityUpdated.RemoveAll(this);
		ANetworkManager::Instance->OnEntityDeleted.RemoveAll(this);
		ANetworkManager::Instance->OnEntityMoved.RemoveAll(this);
	}
	
	// nettoyage des entités
	for (auto& Pair : Entities)
	{
		if (Pair.Value) Pair.Value->Destroy();
	}
	Entities.Empty();
	
	Super::EndPlay(EndPlayReason);
}

void AEntityManager::OnEntityCreated(const FEntityState& State)
{
	// évite les doublons
	if (Entities.Contains(State.Id)) return;

	UE_LOG(LogTemp, Log, TEXT("Entity Created - Id: %d, Model: %s, Scale: %f, Pos: %s"), 
		State.Id, *State.ModelPath, State.Scale, *State.Position.ToString());


	FActorSpawnParameters Params;
	Params.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
	
	AEntityActor* NewEntity = GetWorld()->SpawnActor<AEntityActor>(
		AEntityActor::StaticClass(), 
		FVector::ZeroVector, 
		FRotator::ZeroRotator, 
		Params
	);
	
	if (NewEntity)
	{
		NewEntity->Initialize(State);
		Entities.Add(State.Id, NewEntity);
	}
}

void AEntityManager::OnEntityUpdated(const FEntityState& State)
{
	if (AEntityActor** Found = Entities.Find(State.Id))
	{
		(*Found)->UpdateTarget(State);
	}
}

void AEntityManager::OnEntityDeleted(int32 Id)
{
	if (AEntityActor** Found = Entities.Find(Id))
	{
		if (*Found) (*Found)->Destroy();
		Entities.Remove(Id);
	}
}

void AEntityManager::OnEntityMoved(const FPacketEntityMove& Move)
{
	if (AEntityActor** Found = Entities.Find(Move.Id))
	{
		if (*Found)
		{
			(*Found)->UpdateMove(Move);
		}
	}
}
