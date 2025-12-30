#include "EntityManager.h"

AEntityManager::AEntityManager()
{
	PrimaryActorTick.bCanEverTick = false;
}

void AEntityManager::BeginPlay()
{
	Super::BeginPlay();

	if (ANetworkManager::Instance)
	{
		ANetworkManager::Instance->OnEntityCreated.AddUObject(this, &AEntityManager::OnEntityCreated);
		ANetworkManager::Instance->OnEntityUpdated.AddUObject(this, &AEntityManager::OnEntityUpdated);
		ANetworkManager::Instance->OnEntityDeleted.AddUObject(this, &AEntityManager::OnEntityDeleted);
		ANetworkManager::Instance->OnEntityMoved.AddUObject(this, &AEntityManager::OnEntityMoved);
	}
}

void AEntityManager::EndPlay(const EEndPlayReason::Type EndPlayReason)
{
	if (ANetworkManager::Instance)
	{
		ANetworkManager::Instance->OnEntityCreated.RemoveAll(this);
		ANetworkManager::Instance->OnEntityUpdated.RemoveAll(this);
		ANetworkManager::Instance->OnEntityDeleted.RemoveAll(this);
		ANetworkManager::Instance->OnEntityMoved.RemoveAll(this);
	}
	for (auto& Pair : Entities)
	{
		if (Pair.Value) Pair.Value->Destroy();
	}
	Entities.Empty();
	Super::EndPlay(EndPlayReason);
}

void AEntityManager::OnEntityCreated(const FEntityState& State)
{
	if (Entities.Contains(State.Id)) return;

	FActorSpawnParameters Params;
	Params.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
	
	AEntityActor* NewEntity = GetWorld()->SpawnActor<AEntityActor>(AEntityActor::StaticClass(), FVector::ZeroVector, FRotator::ZeroRotator, Params);
	
	if (NewEntity)
	{
		NewEntity->Initialize(State);
		Entities.Add(State.Id, NewEntity);
		UE_LOG(LogTemp, Log, TEXT("[EntityManager] Spawned Entity %d"), State.Id);
	}
}

void AEntityManager::OnEntityUpdated(const FEntityState& State)
{
	if (Entities.Contains(State.Id))
	{
		Entities[State.Id]->UpdateTarget(State);
	}
}

void AEntityManager::OnEntityDeleted(int32 Id)
{
	if (Entities.Contains(Id))
	{
		if (Entities[Id]) Entities[Id]->Destroy();
		Entities.Remove(Id);
	}
}

void AEntityManager::OnEntityMoved(const FPacketEntityMove& Move)
{
	if (Entities.Contains(Move.Id))
	{
		if (Entities[Move.Id])
		{
			Entities[Move.Id]->UpdateTargetMove(Move);
			// Log simple pour debug
			// UE_LOG(LogTemp, Verbose, TEXT("[EntityManager] Moved Entity %d"), Move.Id);
		}
	}
}
